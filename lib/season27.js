// The steps of the 2027 season after the Kickoff: VCT EMEA Stage 1 and the Game Changers EMEA season. Each one has its page, its
// teams (those the steps before send by themselves, those an editor adds, those of its Liquipedia page), its matches and its final
// places. Pure: the saved data in, what the pages show out. The database is in lib/season27db.js.
// The months are those of the announced Game Changers calendar, whose last row gives the VCT EMEA open qualifiers; no date is made up.

const emea = (id, slug, name, size, month, extra = {}) => ({ id: "e-" + id, circuit: "emea", slug, name, size, month, ...extra });
const gc = (id, slug, name, size, month, extra = {}) => ({ id: "g-" + id, circuit: "gc", slug, name, size, month, ...extra });
const V = "VCT/2027/EMEA/(?:Stage 1|Cup 1)(?:/Europe)?/";
const G = "VCT/2027/Game Changers/EMEA/";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PI = "(?:Open )?Play[- ]?Ins?";
const PO = "(?:Open )?Play[- ]?offs";

// old: the step opens a page the site already had (the owner's choice): no page of its own, no second card, no second date.
const OLD = { q1: ["/vctemea/eu/qualifier-1/overview", "EU Qualifier 1"], q2: ["/vctemea/eu/qualifier-2/overview", "EU Qualifier 2"], pi: ["/vctemea/eu/playoff/overview", "EU Qualifier Playoffs"] };

// month: [first, last] month, 0 = January. page: the exact names its Liquipedia page may take (season27Pages).
export const STEPS = [
  ...[1, 2, 3].map((n) => emea("q" + n, "qualifier-" + n, `Qualifier ${n}`, 0, [0, 1], { old: OLD["q" + n], page: `${V}(?:Open )?Qualifier[ /]${n}` })),
  emea("pi", "open-play-ins", "Open Play-Ins", 16, [1, 1], { old: OLD.pi, page: V + PI }),
  emea("masters", "masters-seoul", "Masters Seoul", 0, null, { page: "VCT/2027/(?:Stage 1/Masters|Masters Seoul|Masters/Seoul|Masters 1)", world: true }),
  ...[4, 5, 6].map((n) => emea("q" + n, "qualifier-" + n, `Qualifier ${n}`, 0, [2, 2], { page: `${V}(?:Open )?Qualifier[ /]${n}` })),
  emea("p1", "open-playoffs-phase-1", "Open Playoffs", 16, [3, 3], { part: "Phase 1", page: `${V}${PO}/Phase 1` }),
  emea("p2", "open-playoffs-phase-2", "Open Playoffs", 16, [3, 3], { part: "Phase 2", page: `${V}${PO}/Phase 2` }),
  emea("cup", "cup-1", "Cup 1", 12, null, { page: "VCT/2027/EMEA/Cup 1" }),
  gc("kick", "kickoff", "Kickoff", 7, [0, 0], { page: G + "Kickoff" }),
  gc("g1", "stage-1-group-stage", "Group Stage", 10, [2, 2], { stage: 1, groups: true, page: G + "Stage 1/Group Stage" }),
  gc("pi1", "stage-1-play-ins", "Play-ins", 0, [3, 3], { stage: 1, page: `${G}Stage 1/${PI}` }),
  gc("po1", "stage-1-play-offs", "Play-offs", 8, [3, 3], { stage: 1, page: `${G}Stage 1(?:/${PO})?` }),
  gc("g2", "stage-2-group-stage", "Group Stage", 10, [5, 5], { stage: 2, groups: true, page: G + "Stage 2/Group Stage" }),
  gc("pi2", "stage-2-play-ins", "Play-ins", 0, [6, 6], { stage: 2, page: `${G}Stage 2/${PI}` }),
  gc("po2", "stage-2-play-offs", "Play-offs", 8, [7, 7], { stage: 2, page: `${G}Stage 2(?:/${PO})?` }),
  gc("gcc", "championship", "Game Changers Championship (GCC)", 0, [8, 9], { page: "VCT/2027/Game Changers/Championship", world: true }),
  ...Array.from({ length: 10 }, (_, i) => gc("c" + (i + 1), "cash-cup-" + (i + 1), "Cash Cup", 0, [i + 1, i + 1], { n: i + 1, page: `${G}Cash Cup/(?:${MONTHS[i + 1]}|${i + 1})` })),
  gc("r1", "regional-stage-1", "Regional Stage 1", 0, [0, 2], { regions: true, page: G + "[^/]+/(?:Split|Stage) 1" }),
  gc("r2", "regional-stage-2", "Regional Stage 2", 0, [3, 5], { regions: true, page: G + "[^/]+/(?:Split|Stage) 2" }),
];
export const stepOf = (id) => STEPS.find((s) => s.id === id) || null;
export const stepAt = (circuit, slug) => STEPS.find((s) => s.circuit === circuit && s.slug === slug) || null;
export const stepHref = (s) => { const { old } = stepOf(s.id); return old ? old[0] : `/saison/2027/${s.circuit}/${s.slug}`; };
export const CIRCUITS = { emea: "VCT EMEA Stage 1", gc: "Game Changers EMEA" };
/** A step's name, in the language of tr: "Stage 1 · Play-ins", "Cash Cup 3", "Open Playoffs · Phase 2". */
export const stepName = (s, tr) => [s.stage && tr("Stage {n}", { n: s.stage }), tr(s.name) + (s.n ? " " + s.n : ""), s.part && tr(s.part)].filter(Boolean).join(" · ");

/**
 * Who goes where. take: the places that go on ([first, last]); "all" every team of the step; "each" the winner of each region;
 * "partners" / "others": of the Kickoff, the teams at the Masters / the partner teams that are not. k is the number of partner teams
 * at the Masters (0 to 3): the published ranges depend on it only. source: teams only an editor can name. n: what the plan says.
 */
export const MOVES = [
  { from: "kickoff", to: "e-masters", take: () => "masters", n: [3, 3] },
  { from: "kickoff", to: "e-pi", take: () => "others", n: [5, 8] },
  { from: "e-q1", to: "e-pi", take: () => [1, 4], n: [4, 4] },
  { from: "e-q2", to: "e-pi", take: () => [1, 3], n: [3, 3] },
  { from: "e-q3", to: "e-pi", take: (k) => [1, 1 + k], n: [1, 4] },
  { from: "e-pi", to: "e-p1", take: (k) => [9 - k, 8], n: [0, 3] },
  { from: "e-q4", to: "e-p1", take: () => [1, 4], n: [4, 4] },
  { from: "e-q5", to: "e-p1", take: () => [1, 4], n: [4, 4] },
  { from: "e-q6", to: "e-p1", take: (k) => [1, 4 - k], n: [1, 4] },
  { source: "Wildcard", to: "e-p1", n: [3, 3] },
  { source: "Game Changers", to: "e-p1", n: [1, 1] },
  { from: "kickoff", to: "e-p2", via: "e-masters", take: () => "partners", n: [0, 3] },
  { from: "e-pi", to: "e-p2", take: (k) => [1, 8 - k], n: [5, 8] },
  { from: "e-p1", to: "e-p2", take: () => [1, 8], n: [8, 8] },
  { from: "e-p2", to: "e-cup", take: () => [1, 7], n: [7, 8] }, // the eighth place is not settled: an editor adds it
  { source: "Stage 3 2026", to: "g-kick", n: [7, 7] },
  { from: "g-kick", to: "g-g1", take: () => "all", n: [7, 7] },
  { source: "GCC 2026", to: "g-g1", n: [3, 3] },
  { from: "g-g1", to: "g-po1", take: () => [1, 4], n: [4, 4] },
  { from: "g-g1", to: "g-pi1", take: () => [5, 10], n: [6, 6] },
  { from: "g-c1", to: "g-pi1", take: () => [1, 1], n: [1, 1] },
  { from: "g-c2", to: "g-pi1", take: () => [1, 1], n: [1, 1] },
  { from: "g-r1", to: "g-pi1", take: () => "each" },
  { from: "g-pi1", to: "g-po1", take: () => [1, 4], n: [4, 4] },
  { from: "g-pi1", to: "g-g2", take: () => [5, 6], n: [2, 2] },
  { from: "g-po1", to: "g-g2", take: () => "all", n: [8, 8] },
  { from: "g-g2", to: "g-po2", take: () => [1, 4], n: [4, 4] },
  { from: "g-g2", to: "g-pi2", take: () => [5, 10], n: [6, 6] },
  ...["g-c3", "g-c4", "g-c5"].map((from) => ({ from, to: "g-pi2", take: () => [1, 1], n: [1, 1] })),
  { from: "g-r2", to: "g-pi2", take: () => "each" },
  { from: "g-pi2", to: "g-po2", take: () => [1, 4], n: [4, 4] },
  { from: "g-po2", to: "g-gcc", take: () => [1, 1], n: [1, 1] },
  { source: "Most championship points", to: "g-gcc", n: [2, 2] },
];

const plain = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
/** A team's name without what sites add or leave out: "Barça eSports" and "Barca Esports" are the same team. */
export const teamKey = (s) => plain(String(s || "").replace(/\b(e-?sports?|team|gaming|club|gg)\b/gi, " ")) || plain(s);
const same = (a, b) => teamKey(a) === teamKey(b);
const real = (n) => !!n && !/^(tbd|tba|bye)$/i.test(String(n).trim());

/** "3rd-4th" -> [3, 4], "1st" -> [1, 1]; null when it says no place. */
export function placeRange(s) {
  const n = [...String(s || "").matchAll(/\d+/g)].map((m) => Number(m[0]));
  return n.length ? [n[0], n[1] || n[0]] : null;
}

/** The teams of a ranking that surely finished between two places: a shared place cut in two names nobody. */
export const between = (ranking, [a, b]) => ranking.filter((r) => r.lo >= a && r.hi <= b).map((r) => r.name);

/** A group stage's ranking from its tables, only when their marks say who goes through and every match is over: [1-4] then the rest. */
function fromGroups(standings, matches, size) {
  const rows = (standings || []).flatMap((s) => s.rows).filter((r) => real(r.team));
  const up = rows.filter((r) => /up/.test(r.status || ""));
  if (!size || rows.length !== size || up.length !== 4 || !matches.length || matches.some((m) => !m.done)) return [];
  return [...up.map((r) => ({ name: r.team, lo: 1, hi: 4 })), ...rows.filter((r) => !up.includes(r)).map((r) => ({ name: r.team, lo: 5, hi: size }))];
}

const pairKey = (m) => [teamKey(m.a), teamKey(m.b)].sort().join("|");
/** Liquipedia's matches first; a result vlr.gg already has fills the same match, in order; with no Liquipedia match, vlr.gg's own. */
export function joinMatches(lp, vlr, hand) {
  const asMatch = (v) => ({ stage: v.stage || "", a: real(v.a) ? v.a : "", b: real(v.b) ? v.b : "", sa: v.sa ?? null, sb: v.sb ?? null, done: !!v.done, live: !!v.live, at: "", bo: 0, vlr: `https://www.vlr.gg${v.path || ""}`, games: [], veto: [] });
  let out;
  if (!lp.length) out = vlr.map(asMatch).filter((m) => m.a || m.b);
  else {
    const left = {};
    for (const v of vlr) if (real(v.a) && real(v.b)) (left[pairKey(v)] ||= []).push(v);
    out = lp.map((m) => {
      const v = m.a && m.b ? (left[pairKey(m)] || []).shift() : null;
      if (!v) return m;
      const swap = !same(v.a, m.a);
      const score = !m.done && v.sa != null && v.sb != null ? { sa: swap ? v.sb : v.sa, sb: swap ? v.sa : v.sb, done: !!v.done, live: !!v.live } : {};
      return { ...m, ...score, vlr: m.vlr || `https://www.vlr.gg${v.path || ""}` };
    });
  }
  return [...out, ...hand.map((m) => ({ stage: m.round || "", a: m.a || "", b: m.b || "", sa: m.sa ?? null, sb: m.sb ?? null, done: m.sa != null && m.sb != null && m.sa !== m.sb, at: m.at || "", bo: m.bo || 0, vlr: "", games: [], veto: [], hand: m.id }))];
}

const day = 864e5;
const LIVE_FOR = 6 * 3600e3;
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");

/**
 * Every step, worked out. saved: { [id]: { lp, vlr, stage, start, end, add, out, order, matches } } (the editors'); read: { [id]: { pages:
 * [a Liquipedia tournament put together], vlr: [matches] } }; kickoff: { masters: [names] (once the three are known), partners: [names] }.
 * Returns { [id]: { ...step, teams: [{ name, from }], wait: [{ from | source, n, got }], ranking, matches, start, end, status } }.
 */
export function buildSeason({ saved = {}, read = {}, kickoff = { masters: [], partners: [] }, now = Date.now() } = {}) {
  const out = {};
  const ready = kickoff.masters.length === 3;
  const atMasters = ready ? kickoff.partners.filter((p) => kickoff.masters.some((m) => same(m, p))) : [];
  const k = ready ? atMasters.length : null;
  const build = (id) => {
    if (out[id]) return out[id];
    const step = stepOf(id);
    const s = saved[id] || {};
    const { pages = [], vlr = [] } = read[id] || {};
    const word = plain(s.stage);
    const mine = (m) => !word || plain(m.stage).includes(word);
    const matches = joinMatches(pages.flatMap((p) => p.matches || []).filter(mine), vlr.filter(mine), s.matches || [])
      .map((m, i) => ({ ...m, id: `${id}-${i + 1}`, live: !m.done && !!(m.live || (m.at && m.a && m.b && Date.parse(m.at) <= now && now - Date.parse(m.at) < LIVE_FOR)) }));

    // the teams: sent by the steps before, then an editor's, then the Liquipedia page's
    const out1 = (s.out || []);
    const teams = [];
    const push = (name, from) => { if (real(name) && !teams.some((t) => same(t.name, name)) && !out1.some((x) => same(x, name))) { teams.push({ name, from }); return true; } return false; };
    const wait = [];
    for (const m of MOVES.filter((x) => x.to === id)) {
      if (m.source) { wait.push({ source: m.source, n: m.n, got: 0 }); continue; }
      let names = [];
      if (m.from === "kickoff") {
        const what = m.take();
        if (ready) names = what === "masters" ? kickoff.masters : what === "partners" ? atMasters : kickoff.partners.filter((p) => !atMasters.includes(p));
      } else {
        const src = build(m.from);
        const rule = m.take(k);
        if (rule === "all") { const size = src.size; names = src.teams.length === size ? src.teams.map((t) => t.name) : []; }
        else if (rule === "each") names = src.winners;
        else if (Number.isFinite(rule[0]) && Number.isFinite(rule[1]) && (k !== null || m.take(0).join() === m.take(1).join())) names = between(src.ranking, rule);
      }
      const from = m.via || m.from;
      const before = teams.length;
      for (const n of names) push(n, from);
      wait.push({ from, n: m.n || null, got: teams.length - before });
    }
    // a final place or a match typed by hand says who plays here too
    for (const n of [...(s.add || []), ...(s.order || []), ...(s.matches || []).flatMap((m) => [m.a, m.b])]) push(n, "hand");
    // a page shared with other steps (a word picks this one's matches) says nothing sure about who plays here: its matches do
    if (pages.length) for (const n of word ? matches.flatMap((m) => [m.a, m.b]) : pages.flatMap((p) => [...(p.participants || []), ...(p.placements || [])].map((x) => x.team))) push(n, "lp");

    // the final places: an editor's order, else Liquipedia's prize table, else a group stage's tables
    const winners = [];
    let ranking = [];
    if ((s.order || []).length) ranking = s.order.filter(real).map((name, i) => ({ name, lo: i + 1, hi: i + 1 }));
    else if (!word) {
      const tables = pages.map((p) => (p.placements || []).map((x) => ({ name: x.team, r: placeRange(x.place) })).filter((x) => x.r && real(x.name)).map((x) => ({ name: x.name, lo: x.r[0], hi: x.r[1] })));
      if (step.regions) winners.push(...tables.flatMap((t) => between(t, [1, 1])));
      else ranking = tables[0] || [];
      if (!ranking.length && step.groups) ranking = fromGroups(pages.flatMap((p) => p.standings || []), matches, step.size);
    }
    if (step.regions && ranking.length) winners.splice(0, winners.length, ...ranking.map((r) => r.name)); // an editor's list: each region's winner

    const lpDay = (key, pick) => { const all = pages.map((p) => p[key]).filter(isDay).sort(); return all.length ? pick(all) : ""; };
    const start = isDay(s.start) ? s.start : lpDay("start", (x) => x[0]);
    const end = isDay(s.end) ? s.end : lpDay("end", (x) => x[x.length - 1]);
    const t0 = start ? Date.parse(start + "T00:00:00Z") : NaN;
    const t1 = end ? Date.parse(end + "T00:00:00Z") + day : Number.isFinite(t0) ? t0 + day : NaN;
    const played = matches.length > 0 && matches.every((m) => m.done);
    const first = ranking.some((r) => r.lo === 1 && r.hi === 1) || winners.length > 0;
    const status = first && (played || !matches.length || now >= t1) ? "over" : matches.some((m) => m.live || m.done) || (now >= t0 && now < t1) ? "on" : now >= t1 ? "over" : "next";
    return (out[id] = { ...step, teams, wait, ranking, winners, matches, start, end, status, pages: pages.length });
  };
  for (const s of STEPS) build(s.id);
  return out;
}

/** The step's first day for sorting: its date, else the first of its month. Infinity when nothing is announced. */
export const stepTime = (s) => (s.start ? Date.parse(s.start + "T00:00:00Z") : s.month ? Date.UTC(2027, s.month[0], 1) : Infinity);
/** Does the step touch this month (y, m from 0)? By its dates when known, else by the announced months. */
export function inMonth(s, y, m) {
  const a = Date.UTC(y, m, 1), b = Date.UTC(y, m + 1, 1);
  if (s.start) { const t0 = Date.parse(s.start + "T00:00:00Z"), t1 = s.end ? Date.parse(s.end + "T00:00:00Z") : t0; return t0 < b && t1 >= a; }
  return y === 2027 && !!s.month && s.month[0] <= m && s.month[1] >= m;
}

/** The little the calendar and the home page need; a step that opens an older page is already on them, with that page's own dates. */
export const slimSteps = (all) => STEPS.filter((s) => !s.old).map(({ id }) => {
  const { circuit, slug, name, n, stage, part, month, start, end, status, teams, size } = all[id];
  return { id, circuit, slug, name, n, stage, part, month, start, end, status, size, count: teams.length };
});
/** The steps' matches that have a time, as the calendar's own: { season: the step, at, a, b, sa, sb, win, live }. */
export const timedMatches = (all) => STEPS.flatMap(({ id }) => all[id].matches.filter((m) => m.at).map((m) => ({
  id: m.id, event: id, step: id, at: m.at, bo: m.bo, a: m.a ? { name: m.a } : null, b: m.b ? { name: m.b } : null,
  sa: m.done ? m.sa : null, sb: m.done ? m.sb : null, win: m.done && m.sa !== m.sb ? (m.sa > m.sb ? "a" : "b") : null, live: m.live,
})));
/** Does the EMEA Kickoff touch this month? Its dates are the editor's: "2027-01-14", or "2027-01" when only the month is known. */
export function kickoffInMonth({ start, end } = {}, y, m) {
  const key = `${y}-${String(m + 1).padStart(2, "0")}`;
  return !!start && start.slice(0, 7) <= key && (end || start).slice(0, 7) >= key;
}
/** What the home page shows: the steps being played, then the next ones; nothing far away (two months). */
export function nextSteps(list, now = Date.now(), max = 4) {
  const on = list.filter((s) => s.status === "on");
  const next = list.filter((s) => s.status === "next" && stepTime(s) < now + 62 * day && (s.start || !s.month || Date.UTC(2027, s.month[1] + 1, 1) > now)).sort((a, b) => stepTime(a) - stepTime(b));
  return [...on, ...next].slice(0, max);
}

/**
 * The Liquipedia pages found ("VCT/2027/EMEA/Cup 1") given to the steps by their exact names. A step an editor gave a page keeps it;
 * two pages for one step (but a regional stage, one page per country) are left to the editor. Returns { steps: { id: [pages] }, others }.
 */
export function season27Pages(titles, saved = {}) {
  const pages = [...new Set(titles.map((t) => t.replace(/_/g, " ")))].filter((t) => !/\/(Statistics|Results|Swiss Stage|Bracket|Ranking)$/i.test(t));
  const steps = {};
  const used = new Set(Object.values(saved).flatMap((s) => s.lp || []).map((p) => p.replace(/_/g, " ")));
  for (const s of STEPS) {
    if (((saved[s.id] || {}).lp || []).length) continue;
    const found = pages.filter((p) => new RegExp(`^${s.page}$`, "i").test(p));
    if (found.length === 1 || (s.regions && found.length)) { steps[s.id] = found.map((p) => p.replace(/ /g, "_")); found.forEach((p) => used.add(p)); }
  }
  return { steps, others: pages.filter((p) => !used.has(p) && !/\/EMEA\/Kickoff\/|^VCT\/2027\/EMEA\/Kickoff$/.test(p)).map((p) => p.replace(/ /g, "_")) };
}
