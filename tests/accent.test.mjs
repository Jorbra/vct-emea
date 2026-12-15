// The accent dots of the footer: their colour must win over the light and dark colours of the site (app/globals.css).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const strength = (sel) => [(sel.match(/\[[^\]]+\]|:root/g) || []).length, /^html/.test(sel) ? 1 : 0];

test("an accent is stronger than every other rule of the site that sets the button colour", () => {
  const rules = [...css.matchAll(/([^{};]+)\{([^{}]*--lime:[^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), colour: /--lime:\s*([^;]+)/.exec(m[2])[1] }));
  const accents = rules.filter((r) => /data-accent/.test(r.sel));
  const others = rules.filter((r) => !/data-accent/.test(r.sel));
  assert.deepEqual(accents.map((r) => /data-accent="(\w+)"/.exec(r.sel)[1]), ["red", "blue", "violet", "orange"]);
  assert.ok(others.length >= 4);
  for (const a of accents) for (const o of others) for (const s of o.sel.split(",")) assert.ok(strength(a.sel)[0] > strength(s.trim())[0], `${a.sel} / ${s}`);
});
