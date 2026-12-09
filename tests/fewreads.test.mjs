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
