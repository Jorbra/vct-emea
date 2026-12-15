"use client";
// The look of the site (lib/look.js) on this device, and in the account of a signed-in visitor.
import { LOOK_KEYS, LOOK_NONE, cleanLook, followPlan } from "../lib/look.js";
import { ACCENT_KEY, BGFX_KEY, DENSITY_KEY, FONT_KEY, PALETTE_KEY, SIZE_KEY } from "../lib/headscripts.js";
import { accountName } from "./account.js";
import { ftOn } from "./Maj40Bits.jsx";

export const MARKS_KEY = "vct-look";
const STORE = { palette: PALETTE_KEY, accent: ACCENT_KEY, bgfx: BGFX_KEY, font: FONT_KEY, textsize: SIZE_KEY, density: DENSITY_KEY };
export const lookFollows = () => ftOn("themecompte") && !!accountName();

const readMarks = () => { try { return JSON.parse(localStorage.getItem(MARKS_KEY)) || {}; } catch { return {}; } };
const saveMarks = (m) => localStorage.setItem(MARKS_KEY, JSON.stringify(m));
const readDevice = () => {
  const g = (a) => localStorage.getItem(STORE[a]) || "";
  return { colours: `${g("palette")}|${g("accent")}`, bgfx: g("bgfx"), font: g("font"), textsize: g("textsize"), density: g("density") };
};

/** Puts settings on this device and on the page. */
function show(look) {
  const d = document.documentElement.dataset;
  const put = (attr, v) => {
    if (v) localStorage.setItem(STORE[attr], v); else localStorage.removeItem(STORE[attr]);
    if ((d[attr] || "") === v) return;
    if (v) d[attr] = v; else delete d[attr];
  };
  for (const [k, v] of Object.entries(look)) {
    if (k === "colours") { const [p, a] = v.split("|"); put("palette", p); put("accent", a); } else put(k, v);
  }
  window.dispatchEvent(new Event("vct-theme")); // the menus show the new choices
}

/** Sends to the account; once it answers, the choices it took are no longer "new" here. */
function send(patch) {
  return fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ look: patch }) })
    .then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !j.look || !accountName()) return;
      const marks = readMarks();
      const device = readDevice();
      for (const k of LOOK_KEYS) {
        const saved = j.look[k];
        // changed again meanwhile: still new, its own answer will come
        if (saved && saved[0] === (device[k] ?? LOOK_NONE[k])) marks[k] = saved[1];
      }
      saveMarks(marks);
    }).catch(() => { /* offline: still marked as new, sent at the next page */ });
}

/** The visitor just picked these settings here (already kept on the device): the account's other devices take them. */
export function lookChosen(...keys) {
  if (!lookFollows()) return;
  try {
    const device = readDevice();
    saveMarks({ ...readMarks(), ...Object.fromEntries(keys.map((k) => [k, "new"])) });
    send({ chosen: Object.fromEntries(keys.map((k) => [k, device[k]])) });
  } catch { /* private mode: on this page only */ }
}

/** This device meets the account: takes its choices, gives it those it does not have. */
export function followLook(account) {
  if (!lookFollows()) return;
  try {
    const plan = followPlan((account.prefs || {}).look, readDevice(), readMarks());
    saveMarks(plan.marks);
    const device = readDevice();
    show(cleanLook({ ...device, ...plan.show })); // all of it: another tab may have taken the choice for this device
    if (Object.keys(plan.chosen).length || Object.keys(plan.had).length) send({ chosen: plan.chosen, had: plan.had });
  } catch { /* private mode */ }
}
