// VCT EMEA Stage 1: the numbers on the arrows can fill every step exactly, and the Play-Ins send on eight teams.
import test from "node:test";
import assert from "node:assert/strict";
import { S1_MOVES, S1_STEPS, s1Count } from "../lib/stage1.js";

const n = (from, to) => S1_MOVES.find((m) => (m.from || m.source) === from && m.to === to).n;

test("however many teams go to the Masters, every step is full", () => {
  for (let k = 0; k <= 3; k++) { // k of the Kickoffs' teams at the Masters
    const inRange = (v, [a, b]) => assert.ok(v >= a && v <= b, `${k}: ${v} not in ${a}-${b}`);
    const toPlayIns = 8 - k, q3 = 16 - toPlayIns - 4 - 3;
    inRange(toPlayIns, n("kick", "pi")); inRange(q3, n("q3", "pi"));
    const direct = 16 - 8 - k, toFirst = 8 - direct; // straight to the second phase, and to the first
    inRange(k, n("masters", "p2")); inRange(direct, n("pi", "p2")); inRange(toFirst, n("pi", "p1"));
    inRange(16 - toFirst - 4 - 4 - 3 - 1, n("q6", "p1"));
  }
});

test("every move joins known steps; a range is written once when both ends are the same", () => {
  const ids = S1_STEPS.map((s) => s.id);
  for (const m of S1_MOVES) { assert.ok(ids.includes(m.to)); assert.ok(m.source || ids.includes(m.from)); }
  assert.equal(s1Count([4, 4]), "4");
  assert.equal(s1Count([0, 3]), "0-3");
});
