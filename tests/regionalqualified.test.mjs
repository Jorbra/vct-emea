// A regional Qualifier Playoffs' teams from vlr.gg when a qualifier's bracket on the site does not match vlr.gg's.
import test from "node:test";
import assert from "node:assert/strict";
import { qualifiedOnVlr } from "../lib/regionalvlr.js";

const m = (stage, a, b, sa, sb, done = true) => ({ stage, a, b, sa, sb, done });

test("the winners of the furthest round with as many matches as places go on", () => {
  const list = [
    m("Quarterfinals", "Alpha", "Bravo", 2, 0), m("Quarterfinals", "Charlie", "Delta", 0, 2),
    m("Quarterfinals", "Echo", "Foxtrot", 2, 1), m("Quarterfinals", "Golf", "Hotel", 1, 2),
    m("Semifinals", "Alpha", "Delta", 2, 1), m("Semifinals", "Echo", "Hotel", 0, 2),
    m("Seed Decider", "Alpha", "Hotel", 1, 2),
  ];
  assert.deepEqual(qualifiedOnVlr(list, 2), ["Alpha", "Hotel"]);
  assert.deepEqual(qualifiedOnVlr([...list, m("Grand Final", "Alpha", "Hotel", 3, 1)], 1), ["Alpha"]);
});

test("nothing while that round is not over", () => {
  const list = [m("Semifinals", "Alpha", "Delta", 2, 1), m("Semifinals", "Echo", "Hotel", null, null, false)];
  assert.deepEqual(qualifiedOnVlr(list, 2), []);
  assert.deepEqual(qualifiedOnVlr([], 2), []);
});
