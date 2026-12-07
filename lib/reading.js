// What the site is reading on Liquipedia and vlr.gg right now, and the last read that ended: one line per source in lp_items
// (kind "reading", key "lp" or "vlr"), for the editor's indicator (components/ReadingBadge.jsx). Never in the way of a read:
// a note that cannot be written is skipped.
import { readItems, saveItem } from "./lpstore.js";

export const SOURCES = ["lp", "vlr"];
// a read noted as going on for longer than this was cut off (a server restart): shown as ended
export const STALE = 90000;

function note(source, entry) {
  try { saveItem("reading", source, entry); } catch { /* the indicator is a convenience */ }
}

/** Runs fn as a read of source ("lp" | "vlr"); what: the page, in a few words. Returns fn's result (errors go through). */
export async function track(source, what, fn) {
  const at = new Date().toISOString();
  note(source, { state: "reading", what: String(what || "").slice(0, 80), at });
  try {
    const out = await fn();
    note(source, { state: "done", what: String(what || "").slice(0, 80), at, end: new Date().toISOString(), ok: true });
    return out;
  } catch (e) {
    note(source, { state: "done", what: String(what || "").slice(0, 80), at, end: new Date().toISOString(), ok: false, error: String(e.message || e).slice(0, 80) });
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
