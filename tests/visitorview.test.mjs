// An editor looking at the site as a visitor: every page that shows a new thing in preview must follow it (lib/session.js).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = fileURLToPath(new URL("../app/", import.meta.url));

test("no page shows the previews from isAdmin alone", () => {
  const pages = fs.readdirSync(app, { recursive: true }).filter((f) => /\.js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(app, f), "utf8")]).filter(([, s]) => /shownApercu\(/.test(s));
  assert.ok(pages.length >= 4);
  for (const [f, s] of pages) {
    const ask = /shownApercu\(.*/.exec(s)[0];
    assert.match(ask, /seesPreviews\(\)|!asVisitor/, f);
  }
});

test("the box is not a change to save: the editor does not hold the page back when it is ticked", () => {
  const home = fs.readFileSync(path.join(app, "../components/AdminHome.jsx"), "utf8");
  assert.match(home, /<label className="sw apvisitor" data-nodirty>/);
});
