// How the site looks for a visitor, beside light or dark: the colours (palette and accent), the animated background, the font, the
// size of the text, the density. Kept on the device and, for a signed-in visitor, in the account. Pure.
import { PALETTES } from "./palettes.js";

const ACCENT_KEYS = ["", "red", "blue", "violet", "orange"];
// palette and accent are one setting, "palette|accent": an accent only means something with the palette it was chosen on
const CHOICES = {
  bgfx: ["", "aurore", "grille", "particules", "vagues"],
  font: ["", "arrondie", "moderne", "esport"],
  textsize: ["", "petit", "grand", "tresgrand"],
  density: ["", "compact"],
};
export const LOOK_KEYS = ["colours", ...Object.keys(CHOICES)];

/** What a setting is when nothing was chosen. */
export const LOOK_NONE = { colours: "|", bgfx: "", font: "", textsize: "", density: "" };

function valid(k, v) {
  if (typeof v !== "string") return false;
  if (k !== "colours") return !!CHOICES[k] && CHOICES[k].includes(v);
  const [p, a, more] = v.split("|");
  return more === undefined && PALETTES.some(([x]) => x === p) && ACCENT_KEYS.includes(a);
}

/** Only the settings and the values the site knows. */
export const cleanLook = (o) => Object.fromEntries(LOOK_KEYS.filter((k) => o && typeof o === "object" && Object.hasOwn(o, k) && valid(k, o[k])).map((k) => [k, o[k]]));

/**
 * The account's look after a device wrote to it: { setting: [value, when] }. chosen: settings the visitor just picked, dated now;
 * had: what a device had before it followed the account, dated 0 and kept only where the account has nothing.
 */
export function mergeLook(look, { chosen, had } = {}, now = Date.now()) {
  const out = { ...(look || {}) };
  for (const [k, v] of Object.entries(cleanLook(had))) if (!out[k]) out[k] = [v, 0];
  for (const [k, v] of Object.entries(cleanLook(chosen))) out[k] = [v, Math.max(now, ((out[k] || [])[1] || 0) + 1)];
  return out;
}

/**
 * What a device does on meeting the account. device: its settings; marks: { setting: date of the account's choice it already has, or
 * "new" for a choice made here that the account has not confirmed }. A choice made while signed in goes everywhere, the latest
 * wins; what a device had before is never replaced by what another one had before. { show, chosen, had, marks }.
 */
export function followPlan(look, device, marks = {}) {
  const plan = { show: {}, chosen: {}, had: {}, marks: { ...marks } };
  for (const k of LOOK_KEYS) {
    const here = device[k] ?? LOOK_NONE[k];
    const unset = here === LOOK_NONE[k];
    const mark = marks[k];
    const saved = look && look[k];
    if (mark === "new") plan.chosen[k] = here;
    else if (!saved) { if (!unset) plan.had[k] = here; }
    else {
      const [value, at] = saved;
      if (at > (mark ?? 0) || (mark === undefined && unset)) { if (value !== here) plan.show[k] = value; }
      plan.marks[k] = Math.max(at, mark ?? 0);
    }
  }
  return plan;
}
