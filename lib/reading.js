// What the site is reading on Liquipedia and vlr.gg right now, and the last read that ended: one line per source in lp_items
// (kind "reading", key "lp" or "vlr"), for the editor's indicator (components/ReadingBadge.jsx). Never in the way of a read:
// a note that cannot be written is skipped.
import { AsyncLocalStorage } from "node:async_hooks";
import { readItems, saveItem } from "./lpstore.js";

export const SOURCES = ["lp", "vlr"];
// a read noted as going on for longer than this was cut off (a server restart): shown as ended
export const STALE = 90000;

/** What a read is, kept short: { kind: event | match | team | player | search | logos | page, events, a, b, name }. */
export function whatOf(w) {
  if (!w || typeof w !== "object") return { kind: "page", name: String(w || "").slice(0, 80) };
  const s = (v) => String(v || "").slice(0, 60);
  const out = { kind: s(w.kind) || "page" };
  if (Array.isArray(w.events)) out.events = w.events.slice(0, 8).map(s);
  for (const k of ["a", "b", "name"]) if (w[k]) out[k] = s(w[k]).replace(/_/g, " ");
  return out;
}

// what a longer task is reading (a team's sheet, a player's): the requests it makes are shown as that, not as their raw pages
const about = new AsyncLocalStorage();
/** Runs fn with its reads shown as w (whatOf). */
export const reading = (w, fn) => about.run(whatOf(w), fn);

function note(source, entry) {
  try { saveItem("reading", source, entry); } catch { /* the indicator is a convenience */ }
}

/** Runs fn as a read of source ("lp" | "vlr"); what: what is read (whatOf). Returns fn's result (errors go through). */
export async function track(source, w, fn) {
  const at = new Date().toISOString();
  const what = about.getStore() || whatOf(w);
  note(source, { state: "reading", what, at });
  try {
    const out = await fn();
    note(source, { state: "done", what, at, end: new Date().toISOString(), ok: true });
    return out;
  } catch (e) {
    note(source, { state: "done", what, at, end: new Date().toISOString(), ok: false, error: String(e.message || e).slice(0, 80) });
    throw e;
  }
}

/** Each source's line, a read left hanging shown as ended. { lp: { state, what, at, end, ok, error } | null, vlr: ... }. Pure but for the read. */
export function readingNow(now = Date.now(), items = readItems("reading")) {
  const out = {};
  for (const s of SOURCES) {
    const r = items[s] || null;
    out[s] = r && r.state === "reading" && now - Date.parse(r.at) > STALE ? { ...r, state: "done", ok: false, error: "cut off", end: r.at } : r;
  }
  return out;
}
