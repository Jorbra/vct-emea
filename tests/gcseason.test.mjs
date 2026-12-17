// The Game Changers 2027 season: the numbers of teams add up, and every event is in the list of a month.
import test from "node:test";
import assert from "node:assert/strict";
import { GC_EVENTS, GC_MOVES, GC_ROWS, gcByMonth, gcMonths } from "../lib/gcseason.js";

const ev = (id) => GC_EVENTS.find((e) => e.id === id);

test("as many teams arrive in an event as it holds", () => {
  for (const e of GC_EVENTS.filter((x) => x.teams)) assert.equal(GC_MOVES.filter((m) => m.to === e.id).reduce((n, m) => n + m.n, 0), e.teams, e.id);
  assert.equal(GC_MOVES.filter((m) => m.from === "g1").reduce((n, m) => n + m.n, 0), 10);
  assert.equal(GC_MOVES.filter((m) => m.from === "g2").reduce((n, m) => n + m.n, 0), 10);
});

test("every move goes to a known event that does not end before", () => {
  for (const m of GC_MOVES) {
    assert.ok(ev(m.to), m.to);
    if (m.from) assert.ok(ev(m.from).x < ev(m.to).x + ev(m.to).w, `${m.from} -> ${m.to}`);
    else assert.ok(m.source);
  }
});

test("boxes of a row never overlap and stay in the year", () => {
  GC_ROWS.forEach((_, r) => {
    const row = GC_EVENTS.filter((e) => e.row === r).sort((a, b) => a.x - b.x);
    row.forEach((e, i) => { assert.ok(e.x >= 0 && e.x + e.w <= 12); if (i) assert.ok(row[i - 1].x + row[i - 1].w <= e.x, e.id); });
  });
});

test("the months: one Cash Cup a month from February to November, each event once", () => {
  assert.deepEqual(GC_EVENTS.filter((e) => e.kind === "cup").map((e) => gcMonths(e)[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(gcMonths(ev("kick")), [0, 0]);
  assert.deepEqual(gcMonths(ev("r1")), [0, 2]);
  assert.deepEqual(gcMonths(ev("k28")), [10, 11]);
  assert.equal(gcByMonth().flatMap((m) => m.events).length, GC_EVENTS.length);
});
