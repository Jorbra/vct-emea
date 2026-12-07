// The regional Qualifier Playoffs (MENA, Türkiye, Game Changers) from vlr.gg's list: their first matches are drawn by hand on
// the site (MENA's semifinals, the GSL opening matches, the upper quarterfinals), so nothing filled them while no editor did.
// Here each vlr.gg match whose two teams are the event's places them in an empty first match, then the finished matches' scores
// go in wherever the site has none (each score unlocks the next round). An editor's own matches and scores are never changed.
import { REGIONS, buildRegional, isOpening, placedElsewhere, regIds } from "./regional.js";
import { inRound, roundOf } from "./vlrmatch.js";

// the order matches are placed in: first rounds first, so a final is never taken for a first match
const rank = (rk) => (/^g[a-d]-o$/.test(rk) ? 0 : /^g[a-d]-/.test(rk) ? 1 : /^r\d+$/.test(rk) ? 2 : { qf: 3, sf: 4, third: 5, gf: 6 }[rk] ?? 9);

/** Which empty first matches a vlr.gg match can go in. A GSL opening needs its group (vlr.gg writes "Opening (A)"). Pure. */
export function openingsFor(rk, openings) {
  if (/^g[a-d]-o$/.test(rk)) return openings.filter((id) => id.startsWith(rk));
  if (/^g[a-d]-/.test(rk) || rk === "gf" || rk === "third") return [];
  return openings.filter((id) => !/^g[a-d]-/.test(id));
}

/** Places and scores what vlr.gg shows for a regional event. mine: the event's matches of vlr.gg's list. Returns the changes, in words. */
export async function regionalFromVlr(db, event, mine) {
  if (!REGIONS.includes(event)) return [];
  const { getRegional, dropStateCache } = await import("./db.js");
  const { setRegionalMatch, saveRegionalScore } = await import("./ractions.js");
  const { teamOf } = await import("./lpmatches.js");
  const { readTeamAliases } = await import("./editor17.js");
  const aliases = readTeamAliases(db);
  const changes = [];
  let r = getRegional(db, event);
  let b = buildRegional(r.manual, r.scores, event);
  const fresh = () => { r = getRegional(db, event); b = buildRegional(r.manual, r.scores, event); };
  const teams = r.teams.map((t) => ({ id: t.slot, name: t.name }));
  const nameOf = (slot) => (teams.find((t) => t.id === slot) || {}).name || "";
  const list = (mine || [])
    .map((v) => ({ v, A: teamOf(teams, v.a, aliases), B: teamOf(teams, v.b, aliases), rk: roundOf(v) }))
    .filter((x) => x.A && x.B && x.A !== x.B)
    .sort((x, y) => rank(x.rk) - rank(y.rk));
  // the site's match of these two teams; two teams can meet twice (a GSL opening, then its decider): the one of vlr.gg's round
  // first, else the one still without a score
  const pair = (A, B, rk = "") => {
    const all = Object.values(b.byId).filter((m) => (m.a === A && m.b === B) || (m.a === B && m.b === A));
    const m = all.find((x) => rk && (x.id === rk || inRound(x.id, rk))) || all.find((x) => x.sa == null) || all[0];
    return m ? { m, swap: m.a === B } : null;
  };
  const openings = regIds(event).filter((id) => isOpening(id, event));

  for (const x of list) {
    if (pair(x.A, x.B)) continue;
    const used = placedElsewhere(r.manual, event, null);
    if (used.has(x.A) || used.has(x.B)) continue;
    const id = openingsFor(x.rk, openings).find((o) => !(r.manual[o] && (r.manual[o].a || r.manual[o].b)));
    if (!id) continue;
    if (setRegionalMatch(db, { event, id, a: x.A, b: x.B }).ok) { changes.push(`${id}: ${nameOf(x.A)} – ${nameOf(x.B)}`); fresh(); }
  }

  // the scores, round after round: a semifinal's result makes the final's teams known
  for (let pass = 0; pass < 8; pass++) {
    let more = false;
    for (const x of list) {
      const { v } = x;
      if (!v.done || v.sa == null || v.sb == null || v.sa === v.sb) continue;
      const p = pair(x.A, x.B, x.rk);
      if (!p || p.m.sa != null) continue;
      const [sa, sb] = p.swap ? [v.sb, v.sa] : [v.sa, v.sb];
      if (saveRegionalScore(db, { event, id: p.m.id, sa, sb }).ok) { changes.push(`Score ${p.m.id}: ${sa}-${sb}`); fresh(); more = true; }
    }
    if (!more) break;
  }

  if (changes.length) {
    try { const { recordAction } = await import("./undo.js"); recordAction(db, `From vlr.gg (${event}): ${changes.join("; ")}`.slice(0, 500), "vlr.gg"); } catch { /* the history is a convenience */ }
    try { const { logSync } = await import("./editor17.js"); logSync(db, changes.map((text) => ({ source: "vlr.gg", event, text }))); } catch { /* the log is a convenience */ }
    dropStateCache();
  }
  return changes;
}
