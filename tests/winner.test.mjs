// The winner of a map must stand out with every palette, also when the accent is white (Carbon): the loser's score is dimmed.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("the loser's score is dimmed next to the winner's", () => {
  const rule = css.split("\n").find((l) => l.includes(".mcsc, .gdone li") && l.includes("b:not(.won, .w)"));
  assert.ok(rule);
  assert.match(rule, /var\(--fg\) 52%, transparent/);
});

test("the menu on the left has no margin, even on the home page where every block has one", () => {
  const col = /@media \(min-width: 1100px\) \{\s*body:has\(\.sitenav\)[\s\S]*?\n\}/.exec(css.replace(/\r/g, ""))[0];
  assert.match(col, /position: fixed !important[\s\S]*margin: 0 !important/);
});
