// A finished match's maps from vlr.gg also go in when the site wrote the match's stream while it was played.
import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../lib/db.js";
import { backfillMaps, writeExtra } from "../lib/vlrmatch.js";

const maps = [{ map: "Haven", a: 13, b: 9 }, { map: "Bind", a: 13, b: 6 }];
const extra = { stream: "https://example.com/live", vod: "", highlights: "", pstats: [], maps };
const rowOf = (db, id) => db.prepare("SELECT stream, mvp, maps FROM mextra WHERE event = 'playoffs' AND id = ?").get(id);

test("a stream written while live does not keep the maps out, and stays as it was", () => {
  const db = openDb(":memory:");
  db.prepare("INSERT INTO mextra (event, id, stream) VALUES ('playoffs', 'eA-f', 'https://example.com/own')").run();
  writeExtra(db, "playoffs", "eA-f", extra, null, null);
  const row = rowOf(db, "eA-f");
  assert.deepEqual(JSON.parse(row.maps), maps);
  assert.equal(row.stream, "https://example.com/own");
});

test("an editor's own maps stay", () => {
  const db = openDb(":memory:");
  const own = [{ map: "Lotus", a: 13, b: 2 }];
  db.prepare("INSERT INTO mextra (event, id, stream, maps) VALUES ('playoffs', 'eA-f', '', ?)").run(JSON.stringify(own));
  writeExtra(db, "playoffs", "eA-f", extra, null, null);
  assert.deepEqual(JSON.parse(rowOf(db, "eA-f").maps), own);
});

test("the matches already read get their maps from the read kept, once", () => {
  const db = openDb(":memory:");
  db.prepare("INSERT INTO mextra (event, id, stream) VALUES ('playoffs', 'eA-f', 'https://example.com/own')").run();
  const items = [{ id: "eA-f", sa: 2, sb: 0 }, { id: "eB-f", sa: null, sb: null }];
  const seen = { "playoffs:eA-f": { full: true, extra } };
  assert.equal(backfillMaps(db, "playoffs", items, seen), 1);
  assert.deepEqual(JSON.parse(rowOf(db, "eA-f").maps), maps);
  assert.equal(backfillMaps(db, "playoffs", items, seen), 0);
});

test("a match the state already shows with its maps asks nothing of the database", () => {
  const db = openDb(":memory:");
  let reads = 0;
  const prepare = db.prepare;
  db.prepare = (sql) => { reads += 1; return prepare(sql); };
  const items = [{ id: "eA-f", sa: 2, sb: 0 }];
  const seen = { "playoffs:eA-f": { full: true, extra } };
  assert.equal(backfillMaps(db, "playoffs", items, seen, { "eA-f": { maps } }), 0);
  assert.equal(reads, 0);
});
