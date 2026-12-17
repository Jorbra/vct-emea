// One turn of reading what visitors asked for (a Liquipedia page, a vlr.gg page), without Next: the site calls it after a
// page is sent (lib/readsoon.js), and on a server that runs it apart from the pages, scripts/tick.mjs does.
import { hasRequests, takeRequest, takeTurn } from "./lpstore.js";
import { fetchRequest } from "./teamfetch.js";
import { fetchVlr, readVlrInfo, refuseVlr, vlrBlocked } from "./vlrfetch.js";

export async function readOneLp() {
  if (!takeTurn("lp")) return;
  // the matches of an event being played first (lib/lpmatches.js): one Liquipedia page per turn at most
  try { const { lpMatchesIfDue } = await import("./lpmatches.js"); if (await lpMatchesIfDue()) return; } catch (e) { console.log(`[lp-matches] ${e.message}`); }
  // the steps of the 2027 season (lib/season27db.js): the pages to read join the list; every 6 hours, which ones exist
  try { const { season27Turn } = await import("./season27db.js"); const { getDb } = await import("./db.js"); if (await season27Turn(getDb())) return; } catch (e) { console.log(`[season27] ${e.message}`); }
  const r = takeRequest("lp:");
  if (!r) return;
  try {
    await fetchRequest(r);
  } catch (e) {
    console.log(`[lp-info] ${r.id}: ${e.message}`); // the page asks again when it refreshes
  }
}

export async function readOneVlr() {
  if (vlrBlocked(readVlrInfo()) || !takeTurn("vlr")) return;
  const r = takeRequest("vlr:");
  if (!r) return;
  try {
    await fetchVlr(r);
  } catch (e) {
    if (e.name === "Refused") refuseVlr(e.message);
    else console.log(`[vlr] ${r.id}: ${e.message}`);
  }
}

/** Both reads, side by side. */
export const readTurn = () => Promise.all([readOneLp(), readOneVlr()]);

/**
 * The rest of a background round (scripts/tick-work.mjs): keeps reading Liquipedia pages visitors wait for, each time the site's
 * turn is free again (one page every 30 s: takeTurn), until `until`, after which no read is started: the round is stopped at 55 s.
 * One read per round made a visitor wait a minute, and a minute more for each page asked for before theirs.
 */
export async function readMoreLp(until, { pending = () => hasRequests(undefined, "lp:"), read = readOneLp, now = Date.now, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  while (now() < until) {
    if (pending()) await read();
    await wait(2000);
  }
}
