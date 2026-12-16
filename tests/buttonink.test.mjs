// The text on the gradient buttons and the open page of the menu: readable on every palette, dark and light.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PALETTES, paletteCss } from "../lib/palettes.js";
import { themeColors } from "../lib/palette.js";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const readable = (lime, ink, end, name) => {
  const far = rgb(lime).map((v, i) => v * 0.7 + rgb(end)[i] * 0.3);
  for (const c of [rgb(lime), far]) assert.ok(contrast(rgb(ink), c) >= 4.5, `${name}: ${contrast(rgb(ink), c).toFixed(1)}`);
};

test("the new look writes with the palette's ink, never a fixed one", () => {
  assert.doesNotMatch(css, /data-ft~="refonte[^\n]*[ {]color: #061016/);
  assert.match(css, /var\(--rf2-ink, #061016\)/);
});

test("readable on every palette, on both themes", () => {
  const out = paletteCss();
  for (const [k, name] of PALETTES.slice(1)) {
    for (const light of [false, true]) {
      const sel = `html[data-palette="${k}"]${light ? '[data-theme="light"]' : ""}:not([data-accent]){`;
      const body = out.split(sel)[1].split("}")[0];
      const get = (v, d) => (new RegExp(`(?:^|;)${v}:([^;]+)`).exec(body) || [])[1] || d;
      readable(get("--lime"), get("--rf2-ink", "#061016"), get("--rf2-end", "#ffffff"), `${name} ${light ? "light" : "dark"}`);
    }
  }
});

test("a one-colour team on the light theme: white on near black", () => {
  const c = themeColors({ mono: true }, false);
  readable(c.accent, c.accentInk, "#000000", "team light");
});
