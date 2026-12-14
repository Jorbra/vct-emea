// Reading the state and the new things asks the database little: on the site, every read is a trip to Turso.
import test from "node:test";
import assert from "node:assert/strict";
import { openDb, getState } from "../lib/db.js";
import { publicApercu, setApercu, APERCU } from "../lib/apercu.js";

const counting = (db) => {
  const box = { n: 0 };
  const prepare = db.prepare;
  db.prepare = (sql) => { box.n += 1; return prepare(sql); };
  return box;
};

test("the new things open to everyone are read in one go, and follow a change at once", () => {
  const db = openDb(":memory:");
  globalThis.__apercuOpen = null;
  const box = counting(db);
  const name = Object.keys(APERCU)[0];
  assert.equal(publicApercu(db)[name], false);
  assert.equal(box.n, 1);
  publicApercu(db);
  assert.equal(box.n, 1);
  setApercu(db, name, true);
  assert.equal(publicApercu(db)[name], true);
  setApercu(db, name, false);
  assert.equal(publicApercu(db)[name], false);
});

test("the state reads the qualifiers in a few reads, not a few per event", () => {
  const db = openDb(":memory:");
  getState(db, "");
  const box = counting(db);
  const state = getState(db, "");
  assert.ok(state.qualifiers.q1 && state.qualifiers.q2);
  assert.ok(box.n < 80, `${box.n} reads`);
});

test("the stats page opens on the event played last", async () => {
  const { latestEvent } = await import("../lib/tstats.js");
  const now = Date.parse("2026-12-01T00:00:00Z");
  const times = { meq1: { a: "2026-11-09T16:00:00Z" }, playoffs: { b: "2026-11-25T16:00:00Z", c: "2027-01-10T16:00:00Z" }, q1: { d: "2026-11-05T18:00:00Z" } };
  assert.equal(latestEvent(["meq1", "q1", "playoffs"], times, now), "playoffs");
  assert.equal(latestEvent(["meq1", "q1"], {}, now), "meq1");
  assert.equal(latestEvent([], times, now), "");
});
