// The 2027 season's steps and the database: what the editors saved (kv "season27"), the Liquipedia and vlr.gg pages read for each
// step, and which of them to read next. The reading itself is the site's usual one (one Liquipedia page every 30 s at most).
import { readItems, saveItem } from "./lpstore.js";
import { STEPS, buildSeason, season27Pages, stepOf } from "./season27.js";
import { parseLp } from "./lpmatches.js";
import { parseVlr } from "./sources.js";
import { mergeTournament } from "./tournamentview.js";
import { teamSlug } from "./paths.js";

const KEY = "season27";
export function readSaved(db) {
  try { const r = db.prepare("SELECT value FROM kv WHERE key = ?").get(KEY); const v = r ? JSON.parse(r.value) : {}; return v && typeof v === "object" ? v : {}; } catch { return {}; }
}

/** The Liquipedia pages of each step: the editors' links, else those recognised by their names. */
export function pagesOf(db, saved = readSaved(db)) {
  const found = (readItems("s27", db).found || {}).titles || [];
  const auto = season27Pages(found, saved);
  const steps = Object.fromEntries(STEPS.map((s) => [s.id, ((saved[s.id] || {}).lp || []).length ? saved[s.id].lp : auto.steps[s.id] || []]));
  return { steps, others: auto.others, auto: auto.steps };
}

/** The Kickoff's three teams at the Masters (none until they are all known) and its partner teams. */
async function kickoffNow(db) {
  const { getState } = await import("./db.js");
  const { buildKickoff, kickPlaces } = await import("./kickoff.js");
  const { teams, manual, scores } = getState(db).kickoff;
  const top = kickPlaces(buildKickoff(manual, scores)).slice(0, 3).map((n) => (n && teams[n - 1] ? teams[n - 1].name : "")).filter(Boolean);
  return { masters: top.length === 3 ? top : [], partners: teams.filter((t) => (t.entry || t.status) === "invited" && t.name).map((t) => t.name) };
}

/** Every step as its page shows it, with the Liquipedia entries it comes from (full: a step's page needs them). */
export async function season27(db, now = Date.now()) {
  const saved = readSaved(db);
  const { steps: pages, others, auto } = pagesOf(db, saved);
  const tournaments = Object.values(pages).some((p) => p.length) ? readItems("tournament", db) : {};
  const lists = Object.values(saved).some((s) => s.vlr) ? readItems("vlr_event", db) : {};
  const merged = {};
  const read = {};
  for (const s of STEPS) {
    const list = pages[s.id].map((p) => { const e = tournaments[p]; return e && e.page ? (merged[p] ||= mergeTournament(e)) : null; }).filter(Boolean);
    const vlr = (saved[s.id] || {}).vlr;
    read[s.id] = { pages: list, vlr: vlr ? (lists[`vlr:${vlr}`] || {}).matches || [] : [] };
  }
  return { steps: buildSeason({ saved, read, kickoff: await kickoffNow(db), now }), saved, pages, auto, others, merged, tournaments };
}

const names = (v, max = 40) => [...new Set((Array.isArray(v) ? v : String(v || "").split(/[\n,;]+/)).map((x) => String(x).trim().slice(0, 60)).filter((x) => x.length > 1))].slice(0, max);
const bad = (error) => ({ ok: false, status: 400, error });

/** What an editor typed for one step. { lp, vlr, stage, start, end, add, out, order, matches }: each one replaces what was saved. */
export function saveStep(db, id, b) {
  const step = stepOf(id);
  if (!step) return bad("Unknown step.");
  const all = readSaved(db);
  const next = { ...(all[id] || {}) };
  if (b.lp !== undefined) {
    const links = (Array.isArray(b.lp) ? b.lp : String(b.lp || "").split(/\s*[\n]\s*/)).map((x) => String(x).trim()).filter(Boolean);
    const pages = links.map(parseLp);
    if (pages.some((p) => !p)) return bad("Liquipedia link not recognised: paste the event's page.");
    if (pages.length > 12) return bad("12 pages at most.");
    next.lp = [...new Set(pages)];
  }
  if (b.vlr !== undefined) {
    const v = String(b.vlr || "").trim();
    next.vlr = v ? parseVlr(v) : "";
    if (v && !next.vlr) return bad("vlr.gg link not recognised: paste the event's page.");
  }
  if (b.stage !== undefined) next.stage = String(b.stage || "").trim().slice(0, 60);
  for (const k of ["start", "end"]) if (b[k] !== undefined) {
    const d = String(b[k] || "");
    if (d && !(/^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + "T00:00:00Z").toJSON()?.startsWith(d))) return bad("That date is not valid.");
    next[k] = d;
  }
  if (next.start && next.end && next.end < next.start) return bad("The end is before the start.");
  for (const k of ["add", "out", "order"]) if (b[k] !== undefined) next[k] = names(b[k]);
  if (b.matches !== undefined) {
    if (!Array.isArray(b.matches) || b.matches.length > 200) return bad("That list of matches is not valid.");
    const list = [];
    for (const [i, m] of b.matches.entries()) {
      const a = String((m && m.a) || "").trim().slice(0, 60), c = String((m && m.b) || "").trim().slice(0, 60);
      if (!a && !c) continue;
      if (a && c && teamSlug(a) === teamSlug(c)) return bad("A team cannot play itself.");
      const score = (x) => (x === "" || x == null ? null : Number(x));
      const sa = score(m.sa), sb = score(m.sb);
      if ([sa, sb].some((x) => x !== null && !(Number.isInteger(x) && x >= 0 && x <= 5)) || (sa === null) !== (sb === null)) return bad("That score is not valid.");
      const at = m.at ? new Date(m.at) : null;
      if (at && !Number.isFinite(at.getTime())) return bad("That date is not valid.");
      list.push({ id: "h" + (i + 1), a, b: c, sa, sb, at: at ? at.toISOString() : "", bo: [1, 3, 5].includes(Number(m.bo)) ? Number(m.bo) : 3, round: String(m.round || "").trim().slice(0, 60) });
    }
    next.matches = list;
  }
  for (const [k, v] of Object.entries(next)) if (!v || (Array.isArray(v) && !v.length)) delete next[k];
  if (Object.keys(next).length) all[id] = next; else delete all[id];
  db.prepare("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(KEY, JSON.stringify(all));
  return { ok: true, message: `Saison 2027 : ${step.slug} (${step.circuit === "gc" ? "Game Changers" : "VCT EMEA"}) enregistré` };
}

// ---- reading

const HOT = 10 * 60000; // a match within 12 hours, or the step's days
const IDLE = 12 * 3600000;
const LOOK = 6 * 3600000; // the list of the season's pages
const PREFIXES = ["VCT/2027/EMEA/", "VCT/2027/Game Changers"];

/** A step's pages to ask for now: one never read, one read over 10 minutes ago while it is played, over 12 hours ago otherwise. */
export function pagesDue(steps, pages, tournaments, now = Date.now()) {
  const out = [];
  for (const s of STEPS) {
    const x = steps[s.id];
    const t0 = x.start ? Date.parse(x.start) - 864e5 : NaN, t1 = x.end ? Date.parse(x.end) + 2 * 864e5 : t0 + 3 * 864e5;
    const hot = (x.status !== "over" && now >= t0 && now <= t1) || x.matches.some((m) => !m.done && m.at && Math.abs(now - Date.parse(m.at)) < 12 * 3600e3);
    for (const p of pages[s.id]) {
      const e = tournaments[p];
      const age = e ? now - Date.parse(e.fetched) : Infinity;
      if (age >= (hot ? HOT : IDLE) && !out.some((o) => o.page === p)) out.push({ page: p, first: hot || !e });
    }
  }
  return out;
}

/**
 * Part of the site's Liquipedia turn: asks for the steps' pages that are due (read in the usual queue) and, every 6 hours, looks at
 * which pages of the season exist. Returns true when it used the turn itself.
 */
export async function season27Turn(db, now = Date.now(), { api } = {}) {
  const meta = readItems("s27", db);
  if (now - Number(meta.asked || 0) >= 2 * 60000) {
    // written without a time: the stamp of what was read (itemsStamp) must not move for this
    db.prepare("INSERT OR REPLACE INTO lp_items (kind, key, json, at) VALUES ('s27', 'asked', ?, '')").run(String(now));
    const { requestFetch } = await import("./teamfetch.js");
    const { steps, pages, tournaments } = await season27(db, now);
    for (const p of pagesDue(steps, pages, tournaments, now)) requestFetch({ kind: "tournament", page: p.page }, now, p.first);
  }
  const look = meta.found || {};
  if (now - Date.parse(look.at || 0) < LOOK) return false;
  const ask = api || (await import("./teamfetch.js")).lpApi;
  const titles = [];
  try {
    for (const prefix of PREFIXES) {
      const j = await ask({ action: "query", list: "allpages", apprefix: prefix, apfilterredir: "nonredirects", aplimit: "500" });
      titles.push(...((j.query && j.query.allpages) || []).map((p) => p.title));
    }
    saveItem("s27", "found", { at: new Date(now).toISOString(), titles }, db);
    console.log(`[season27] ${titles.length} pages of the season on Liquipedia`);
  } catch (e) {
    // the pages known stay; asked again in an hour
    saveItem("s27", "found", { at: new Date(now - LOOK + 3600000).toISOString(), titles: look.titles || [], error: e.message }, db);
    console.log(`[season27] ${e.message}`);
  }
  return true;
}

/** The vlr.gg events of the steps whose list is due, for the vlr.gg round (lib/vlrmatch.js): every 3 minutes while one is played. */
export async function season27Vlr(db, lists, now = Date.now()) {
  const saved = readSaved(db);
  if (!Object.values(saved).some((s) => s.vlr)) return [];
  const { steps } = await season27(db, now);
  const out = [];
  for (const s of STEPS) {
    const id = (saved[s.id] || {}).vlr;
    if (!id || out.some((o) => o.vlrId === id)) continue;
    const list = lists[`vlr:${id}`];
    const age = list ? now - Date.parse(list.at) : Infinity;
    const x = steps[s.id];
    const live = x.matches.some((m) => m.live);
    if (age > (live ? 3 * 60000 : x.status === "on" ? 20 * 60000 : IDLE)) out.push({ vlrId: id, live, age });
  }
  return out;
}

// ---- the pages

/** The site's own logo of each team it knows, by name. */
function siteLogos(state) {
  const out = {};
  const add = (list) => { for (const t of list || []) if (t && t.name && t.logo) out[teamSlug(t.name)] ||= t.logo; };
  add(state.kickoff.teams); add(state.teams);
  for (const r of Object.values(state.regional || {})) add(r.teams);
  for (const q of Object.values(state.qualifiers || {})) add(q.slots);
  return out;
}

/** What a step's page shows. null for an unknown address. */
export async function stepPage(db, circuit, slug, now = Date.now()) {
  const { stepAt, MOVES } = await import("./season27.js");
  const step = stepAt(circuit, slug);
  if (!step) return null;
  const { getState } = await import("./db.js");
  const { lpData } = await import("./lpdata.js");
  const s = await season27(db, now);
  const x = s.steps[step.id];
  const { dir } = lpData();
  const word = !!(s.saved[step.id] || {}).stage;
  const lps = s.pages[step.id].map((p) => s.tournaments[p]).filter((e) => e && e.page).map((e) => mergeTournament(e, dir));
  const site = siteLogos(getState(db));
  const logos = Object.assign({}, ...lps.map((p) => p.logos));
  const mark = (name) => {
    if (!name) return;
    const k = teamSlug(name);
    logos[name] = { logo: "", logoDark: "", ...(logos[name] || {}), site: site[k] || "", href: dir.teams[k] || site[k] ? `/team/${k}` : "" };
  };
  for (const t of x.teams) mark(t.name);
  for (const r of x.ranking) mark(r.name);
  for (const m of x.matches) { mark(m.a); mark(m.b); }
  const { countStats } = await import("./tournamentview.js");
  const lp = {
    matches: x.matches, logos, people: Object.assign({}, ...lps.map((p) => p.people)),
    standings: word ? [] : lps.flatMap((p) => p.standings), participants: word ? [] : lps.flatMap((p) => p.participants || []),
    stats: word || lps.length !== 1 ? [] : lps[0].stats, counted: countStats(x.matches), talent: word || lps.length !== 1 ? [] : lps[0].talent || [],
    format: word || lps.length !== 1 ? [] : lps[0].format || [], sources: lps.map((p) => ({ url: p.url, fetched: p.fetched })),
  };
  const { matches: _m, ...rest } = x;
  return {
    step: { ...rest, page: undefined }, lp,
    next: MOVES.filter((m) => m.from === step.id).map((m) => ({ to: m.to, n: m.n || null, take: typeof m.take(0) === "string" ? m.take(0) : m.take(0).join() === m.take(1).join() ? m.take(0) : null })),
    pending: s.pages[step.id].some((p) => !s.tournaments[p]),
    vlr: (s.saved[step.id] || {}).vlr || "",
  };
}

/** For the calendar, the home page and the season's page: the steps in short, and their matches with a time. */
export async function seasonShort(db, now = Date.now()) {
  const { slimSteps, timedMatches } = await import("./season27.js");
  const { getState } = await import("./db.js");
  const { eventStatus } = await import("./status.js");
  const { steps } = await season27(db, now);
  const state = getState(db);
  const site = siteLogos(state);
  const info = (state.info || {}).kickoff || {};
  const logo = (t) => (t ? { ...t, logo: site[teamSlug(t.name)] || "" } : null);
  // the EMEA Kickoff, where the season starts: its own page and dates, not a step
  const kickoff = { start: info.start || "", end: info.end || "", state: (eventStatus(state).kickoff || {}).state || "soon", count: state.kickoff.teams.filter((t) => t.name).length };
  return { steps: slimSteps(steps), kickoff, matches: timedMatches(steps).map((m) => ({ ...m, a: logo(m.a), b: logo(m.b) })) };
}
/** The same, or null when the new thing is still in preview for this visitor. */
export async function seasonFor(db, editor) {
  const { shownApercu } = await import("./apercu.js");
  if (!shownApercu(db, editor).includes("etapes27")) return null;
  try { return await seasonShort(db); } catch (e) { console.log(`[season27] ${e.message}`); return null; }
}

/** What the editor's page needs: each step as typed and as worked out. */
export async function season27Editor(db) {
  const s = await season27(db);
  const tours = Object.fromEntries(Object.values(s.pages).flat().map((p) => { const e = s.tournaments[p]; return [p, e ? { at: e.fetched, ok: !!e.page, matches: (e.matches || []).length } : null]; }));
  const look = readItems("s27", db).found || {};
  return {
    steps: STEPS.map((x) => {
      const r = s.steps[x.id];
      return { id: x.id, saved: s.saved[x.id] || {}, pages: s.pages[x.id], auto: !!s.auto[x.id], teams: r.teams, ranking: r.ranking.map((y) => y.name), status: r.status, start: r.start, end: r.end, matches: r.matches.length };
    }),
    others: s.others, read: tours, looked: { at: look.at || "", n: (look.titles || []).length, error: look.error || "" },
  };
}
