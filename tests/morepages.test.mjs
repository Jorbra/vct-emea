// The phone's "More" panel put in order (lib/morepages.js, preview "plus2").
import test from "node:test";
import assert from "node:assert/strict";
import { MORE_GROUPS, addRecent, filterPages } from "../lib/morepages.js";
import { makeT } from "../lib/i18n.js";
import { APERCU } from "../lib/apercu.js";

const fr = makeT("fr");
const FR = new Proxy({}, { get: (_, k) => (fr(k) !== k ? fr(k) : undefined) });

test("more panel: 26 pages in four groups, each address once, every name in French", () => {
  const all = MORE_GROUPS.flatMap(([, l]) => l);
  assert.equal(MORE_GROUPS.length, 4);
  assert.equal(all.length, 26);
  assert.equal(new Set(all.map(([h]) => h)).size, 26);
  for (const [title, list] of MORE_GROUPS) {
    assert.ok(FR[title], title);
    for (const [, label] of list) assert.ok(FR[label] || label === "LFT" || label === "Fantasy" || label === "Quiz" || label === "Stats" || label === "Agents" || label === "Tier list", label);
  }
  assert.ok(APERCU.plus2);
});

test("more panel: the search finds French names without accents, by several words or by address", () => {
  const hrefs = (q) => filterPages(MORE_GROUPS, q, fr).map(([h]) => h);
  assert.deepEqual(hrefs("lexique"), ["/lexique"]);
  assert.deepEqual(hrefs("equipe"), ["/equipes"]);
  assert.deepEqual(hrefs("RECAP"), ["/jour"]);
  assert.deepEqual(hrefs("comparer joueurs"), ["/compare"]);
  assert.deepEqual(hrefs("transfers"), ["/transfers"]);
  assert.deepEqual(hrefs("zzz"), []);
  assert.equal(hrefs("  ").length, 26);
});

test("more panel: recent pages put the last first, once, four at most, and only the panel's pages", () => {
  let r = [];
  for (const h of ["/stats", "/", "/lexique", "/stats", "/map", "/news", "/quiz", "/admin"]) r = addRecent(r, h);
  assert.deepEqual(r, ["/quiz", "/news", "/map", "/stats"]);
  assert.deepEqual(addRecent(["/nope", "/map"], ""), ["/map"]);
  assert.deepEqual(addRecent("bad", "/jour"), ["/jour"]);
});
