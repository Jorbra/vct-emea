// The editor's reading indicator: each read of Liquipedia or vlr.gg is noted when it starts and when it ends.
import test from "node:test";
import assert from "node:assert/strict";
import { readingNow, track } from "../lib/reading.js";
import { phaseOf } from "../lib/readingphase.js";

test("a read is noted while it goes on, then as ended (with its error if it failed)", async () => {
  let seen;
  const out = await track("vlr", "/event/matches/1", async () => { seen = readingNow().vlr; return 7; });
  assert.equal(out, 7);
  assert.equal(seen.state, "reading");
  assert.equal(seen.what, "/event/matches/1");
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
