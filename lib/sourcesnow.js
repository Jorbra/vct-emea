// Right after an editor saves an event's links (Sources), the site reads them at once instead of waiting for the next round:
// vlr.gg's list of the event's matches (and the stages it holds, to pick from), Toornament's tournament, Liquipedia's page.
// Returns what each read found, for the editor to see it worked: { vlr, toornament, lp }, each null when not followed.
import { readItems, saveItem } from "./lpstore.js";
import { readSources } from "./sources.js";
import { parseEventMatches, stageMatches, vlrSources } from "./vlrmatch.js";
import { readVlrInfo, refuseVlr, vlrBlocked } from "./vlrfetch.js";
import { lpMatchPages } from "./lpmatches.js";

const UA = "vct-emea-site/1.0 (personal tournament site)";
const LP_API = "https://liquipedia.net/valorant/api.php";

/** vlr.gg's stages in a list of matches (the round's name written before it left out), most matches first: [{ stage, matches }]. Pure. */
export function stagesOf(matches) {
  const n = new Map();
  for (const m of matches || []) {
    let s = String(m.stage || "").replace(/\s+/g, " ").trim();
    const series = String(m.series || "").replace(/\s+/g, " ").trim();
    if (series && s.toLowerCase().startsWith(series.toLowerCase())) s = s.slice(series.length).replace(/^[\s:–-]+/, "").trim();
    if (s) n.set(s, (n.get(s) || 0) + 1);
  }
  return [...n].map(([stage, count]) => ({ stage, matches: count })).sort((a, b) => b.matches - a.matches || a.stage.localeCompare(b.stage));
}

async function readVlr(db, event, fetcher) {
  const { events } = vlrSources(db);
  const v = events.find((x) => x.event === event);
  if (!v) return null;
  if (vlrBlocked(readVlrInfo())) return { error: "vlr.gg is paused for a day (it refused the site)." };
  const res = await fetcher(`https://www.vlr.gg/event/matches/${v.vlr}/?series_id=all`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  if ([401, 403, 429, 503].includes(res.status)) { refuseVlr(res.status); return { error: `vlr.gg refused: ${res.status}` }; }
  if (!res.ok) return { error: res.status === 404 ? "no such event on vlr.gg" : `vlr.gg ${res.status}` };
  const all = parseEventMatches(await res.text());
  saveItem("vlr_event", `vlr:${v.vlr}`, { at: new Date().toISOString(), matches: all }, db);
  const shared = events.filter((x) => x.vlr === v.vlr).length > 1;
  const mine = stageMatches(all, v.stage, shared);
  return { matches: mine.length, total: all.length, done: mine.filter((m) => m.done).length, stages: stagesOf(all).slice(0, 12) };
}

async function readToornament(db, event) {
  const { toornamentIds, syncIfDue } = await import("./toornament.js");
  if (!toornamentIds(db)[event]) return null;
  const changed = await syncIfDue(Date.now(), { only: event });
  const meta = readItems("tsync_meta", db)[event] || {};
  return meta.error ? { error: meta.error } : { changed, teams: meta.teams || 0 };
}

async function readLp(db, event, fetcher) {
  const s = readSources(db)[event] || {};
  if (lpMatchPages(db)[event]) {
    const { lpMatchesIfDue } = await import("./lpmatches.js");
    await lpMatchesIfDue(Date.now(), { only: event });
    const pages = lpMatchPages(db)[event];
    const last = readItems("lpm_meta", db)[pages[pages.length - 1]] || {};
    return last.error ? { error: last.error } : { matches: last.matches || 0, changes: last.changes || 0 };
  }
  if (!s.lp || s.lp === "off") return null;
  // an event whose matches are not read there: the page is only checked, so a wrong link shows at once
  const res = await fetcher(`${LP_API}?action=query&titles=${encodeURIComponent(s.lp)}&format=json&formatversion=2`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) return { error: `Liquipedia ${res.status}` };
  const page = (((await res.json()).query || {}).pages || [])[0] || {};
  return page.missing ? { error: "no such page" } : { found: true };
}

const safe = (p) => p.catch((e) => ({ error: String(e.message || e).slice(0, 120) }));

export async function readSourcesNow(db, event, { fetcher = (...x) => fetch(...x) } = {}) {
  const [vlr, toornament, lp] = await Promise.all([safe(readVlr(db, event, fetcher)), safe(readToornament(db, event)), safe(readLp(db, event, fetcher))]);
  return { vlr, toornament, lp };
}
