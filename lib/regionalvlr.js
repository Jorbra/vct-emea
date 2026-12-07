// The regional Qualifier Playoffs (MENA, Türkiye, Game Changers) from vlr.gg's list: their first matches are drawn by hand on
// the site (MENA's semifinals, the GSL opening matches, the upper quarterfinals), so nothing filled them while no editor did.
// Here each vlr.gg match whose two teams are the event's places them in an empty first match, then the finished matches' scores
// go in wherever the site has none (each score unlocks the next round). An editor's own matches and scores are never changed.
import { REGIONS, REG_QUALIFIERS, buildRegional, isOpening, placedElsewhere, regIds } from "./regional.js";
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

// a bracket round's depth: the further, the higher
const depth = (rk) => { const n = Number((/^r(\d+)$/.exec(rk) || [])[1]); return n ? 1 / n : { qf: 1 / 8, sf: 1 / 4, gf: 1 / 2 }[rk] || 0; };

/**
 * The n teams a qualifier sends on, as vlr.gg's list shows them: the winners of its furthest round with n matches, all over
 * (Türkiye's two semifinal winners, a MENA qualifier's final winner). [] while that round is not over. Pure.
 */
export function qualifiedOnVlr(mine, n) {
  const by = {};
  for (const m of mine || []) { const rk = roundOf(m); if (depth(rk)) (by[rk] ||= []).push(m); }
  const round = Object.keys(by).filter((rk) => by[rk].length === n).sort((x, y) => depth(y) - depth(x))[0];
  if (!round || !by[round].every((m) => m.done && m.sa != null && m.sb != null && m.sa !== m.sb)) return [];
  return by[round].map((m) => (m.sa > m.sb ? m.a : m.b));
}

/**
 * A regional Qualifier Playoffs' places that wait for a qualifier's team while that qualifier's bracket here is not finished
 * (its table on the site does not match vlr.gg's): the team vlr.gg shows qualified goes in an empty place. A place already
 * filled, by hand or by the qualifier's results, is never changed. listOf(qualifierEvent): that qualifier's matches on vlr.gg.
 * Returns the changes, in words.
 */
export async function fillQualifiedFromVlr(db, event, listOf) {
  const qs = REG_QUALIFIERS[event];
  if (!qs) return [];
  const { getRegional, REG_QUALIFY_OF, dropStateCache } = await import("./db.js");
  const { setRegionalTeam } = await import("./ractions.js");
  const { norm } = await import("./lpmatches.js");
  const changes = [];
  for (const [source, qev] of Object.entries(qs)) {
    const teams = getRegional(db, event).teams;
    const empty = teams.filter((t) => t.source === source && !t.name).sort((x, y) => x.pos - y.pos);
    if (!empty.length) continue;
    const have = new Set(teams.filter((t) => t.name).map((t) => norm(t.name)));
    const fresh = qualifiedOnVlr(listOf(qev), REG_QUALIFY_OF[qev] || 1).filter((n) => !have.has(norm(n)));
    for (const [i, t] of empty.entries()) {
      const name = fresh[i];
      if (!name) break;
      if (setRegionalTeam(db, { event, slot: t.slot, name }).ok) changes.push(`${source} #${t.pos}: ${name}`);
    }
  }
  if (changes.length) {
    try { const { recordAction } = await import("./undo.js"); recordAction(db, `From vlr.gg (${event}), qualified teams: ${changes.join("; ")}`.slice(0, 500), "vlr.gg"); } catch { /* the history is a convenience */ }
    dropStateCache();
  }
  return changes;
}
