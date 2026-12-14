// Improvements 5: the maps really played (home banner, quiz, editor), the EU Qualifier Playoffs in the hall of fame,
// the logos kept by the server with a tag.
import test from "node:test";
import assert from "node:assert/strict";
import { MAP_POOL, playedMapPool } from "../lib/schedule.js";
import { quizPool } from "../lib/round6.js";
import { euPlayoffsWinners } from "../lib/round8.js";
import { getDb } from "../lib/db.js";

const withMaps = (lists) => ({ extra: { q1: Object.fromEntries(lists.map((maps, i) => [`m${i}`, { maps: maps.map((map) => ({ map })) }])) } });

test("maps played: the most played first, names as the pool writes them, TBD left out, the fixed list when too few", () => {
  const st = withMaps([["Lotus", "summit", "Haven"], ["Lotus", "Summit", "TBD"], ["lotus", "Bind", ""], ["Haven"]]);
  assert.deepEqual(playedMapPool(st), ["Lotus", "Haven", "Summit", "Bind"]);
  assert.deepEqual(playedMapPool(withMaps([["Lotus"], ["Bind"]])), MAP_POOL);
  assert.deepEqual(playedMapPool(null), MAP_POOL);
  assert.ok(MAP_POOL.includes("Summit"), "Summit can be picked in the editor");
});

test("quiz: from the week of 21 December, the maps really played (in a fixed order); the weeks before keep the old list", () => {
  const st = withMaps([["Lotus", "Summit"], ["Haven", "Bind"], ["Lotus"]]);
  assert.deepEqual(quizPool(st, "2026-12-21"), ["Bind", "Haven", "Lotus", "Summit"]);
  assert.deepEqual(quizPool(st, "2026-12-28"), ["Bind", "Haven", "Lotus", "Summit"]);
  const before = quizPool(st, "2026-12-14");
  assert.ok(before.includes("Ascent") && !before.includes("Summit"), "a quiz already answered does not change");
});

test("hall of fame: the EU Qualifier Playoffs list the winners of their two brackets' finals, once both are played", () => {
  const m = (id, win) => ({ event: "playoffs", id, a: { name: id + " A" }, b: { name: id + " B" }, win });
  assert.equal(euPlayoffsWinners([m("eA-f", "a"), m("eB-f", "b"), m("s5-m1", "a")]), "eA-f A, eB-f B");
  assert.equal(euPlayoffsWinners([m("eA-f", "a"), m("eB-f", "")]), "", "a final still to play");
  assert.equal(euPlayoffsWinners([]), "");
});

test("logos: read once then kept, a tag the browser can send back for a short 'same', the editor's save empties the copy", async () => {
  const { GET } = await import("../app/api/logos/[file]/route.js");
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO lp_logos (file, data) VALUES (?, ?)").run("ZZT.png", Buffer.from([1, 2, 3]));
  const ask = (file, headers = {}) => GET(new Request(`http://x/api/logos/${file}`, { headers }), { params: Promise.resolve({ file }) });
  const r = await ask("ZZT.png");
  assert.equal(r.status, 200);
  const tag = r.headers.get("etag");
  assert.match(tag, /^"[0-9a-f]{16}"$/);
  assert.match(r.headers.get("cache-control"), /max-age=300, stale-while-revalidate=/);
  assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [1, 2, 3]);
  const same = await ask("ZZT.png", { "if-none-match": tag });
  assert.equal(same.status, 304);
  // kept: a change straight in the database is not seen until the copy is emptied (as saving a logo does)
  db.prepare("UPDATE lp_logos SET data = ? WHERE file = ?").run(Buffer.from([9]), "ZZT.png");
  assert.equal((await ask("ZZT.png", { "if-none-match": tag })).status, 304);
  globalThis.__logoData = null;
  const fresh = await ask("ZZT.png", { "if-none-match": tag });
  assert.equal(fresh.status, 200);
  assert.deepEqual([...new Uint8Array(await fresh.arrayBuffer())], [9]);
  assert.equal((await ask("nothing.png")).status, 404);
  assert.equal((await ask("../x.png")).status, 404);
});
