// The editor's reading indicator: each read of Liquipedia or vlr.gg is noted when it starts and when it ends.
import test from "node:test";
import assert from "node:assert/strict";
import { reading, readingNow, track } from "../lib/reading.js";
import { labelOf, phaseOf } from "../lib/readingphase.js";

test("a read is noted while it goes on, then as ended (with its error if it failed)", async () => {
  let seen;
  const out = await track("vlr", { kind: "event", events: ["mena"] }, async () => { seen = readingNow().vlr; return 7; });
  assert.equal(out, 7);
  assert.equal(seen.state, "reading");
  assert.deepEqual(seen.what, { kind: "event", events: ["mena"] });
  const done = readingNow().vlr;
  assert.equal(done.state, "done");
  assert.equal(done.ok, true);
  await assert.rejects(track("lp", "Some/Page", async () => { throw new Error("Liquipedia answered 500"); }));
  assert.deepEqual([readingNow().lp.state, readingNow().lp.ok, readingNow().lp.error], ["done", false, "Liquipedia answered 500"]);
});

test("a read left hanging (a restart) shows as ended; a burst of reads counts as one", () => {
  const at = new Date(0).toISOString();
  assert.equal(readingNow(200000, { lp: { state: "reading", at } }).lp.state, "done");
  assert.equal(readingNow(1000, { lp: { state: "reading", at } }).lp.state, "reading");
  assert.equal(phaseOf(null, 0), "idle");
  assert.equal(phaseOf({ state: "done", at, end: at }, 5000), "reading"); // 5 s after a page: the next one may come
  assert.equal(phaseOf({ state: "done", at, end: at }, 20000), "done");
});

test("what is read, in words: the event, the match, the team or player behind a sheet's requests", async () => {
  const names = { mena: "MENA Qualifier Playoffs", q1: "EU Qualifier 1", naq1: "NA Qualifier 1", meq1: "ME Qualifier 1" };
  const ev = (e) => names[e] || e;
  assert.deepEqual(labelOf({ kind: "event", events: ["mena"] }, ev), ["{event}", { event: "MENA Qualifier Playoffs" }]);
  assert.deepEqual(labelOf({ kind: "event", events: ["meq1", "naq1", "mena"] }, ev), ["{event}", { event: "ME Qualifier 1, NA Qualifier 1 +1" }]);
  assert.deepEqual(labelOf({ kind: "match", events: ["q1"], a: "Team A", b: "Team B" }, ev), ["{event}: {a} – {b}", { event: "EU Qualifier 1", a: "Team A", b: "Team B" }]);
  assert.deepEqual(labelOf({ kind: "player", name: "Some Player" }), ["player {name}", { name: "Some Player" }]);
  // a team's sheet asks Liquipedia several pages: each shows as the team
  let seen;
  await reading({ kind: "team", name: "Team_A" }, () => track("lp", { kind: "page", name: "Team_A/Results" }, async () => { seen = readingNow().lp.what; }));
  assert.deepEqual(seen, { kind: "team", name: "Team A" });
});
