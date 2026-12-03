// A tournament's saved Liquipedia information put together for its page: the stages read on pages of their own joined to the
// main page, the teams' logos and links, and the numbers counted from the matches when Liquipedia has no Statistics page. Pure.
import { teamSlug } from "./paths.js";

const by = (f) => (a, b) => f(b) - f(a);

/** The players' numbers, the agents picked and the maps played, counted from the matches' details. */
export function countStats(matches) {
  const players = new Map();
  const agents = new Map();
  const maps = new Map();
  let comps = 0;
  const map = (name) => { if (!maps.has(name)) maps.set(name, { map: name, played: 0, picks: 0, bans: 0, deciders: 0 }); return maps.get(name); };
  for (const m of matches || []) {
    for (const v of m.veto || []) {
      for (const name of [v.a, v.b].filter(Boolean)) {
        const e = map(name);
        if (v.kind === "pick") e.picks++;
        else if (v.kind === "ban") e.bans++;
        else if (v.kind === "decider") e.deciders++;
      }
    }
    for (const g of m.games || []) {
      if (g.map) map(g.map).played++;
      for (const list of [g.aa, g.ab]) {
        if (!list || !list.length) continue;
        comps++;
        for (const a of list) agents.set(a, (agents.get(a) || 0) + 1);
      }
      for (const [side, name, agent, k, d, a] of g.players || []) {
        const team = side === "a" ? m.a : m.b;
        const key = `${name.toLowerCase()}|${team}`;
        if (!players.has(key)) players.set(key, { name, team, maps: 0, k: 0, d: 0, a: 0, agents: {} });
        const p = players.get(key);
        p.maps++;
        p.k += k || 0;
        p.d += d || 0;
        p.a += a || 0;
        if (agent) p.agents[agent] = (p.agents[agent] || 0) + 1;
      }
    }
  }
  return {
    players: [...players.values()].map((p) => ({ ...p, kd: p.d ? p.k / p.d : p.k, agents: Object.entries(p.agents).sort((x, y) => y[1] - x[1]).map(([a]) => a) }))
      .sort(by((p) => p.kd)).filter((p) => p.maps > 0),
    agents: [...agents.entries()].map(([agent, picks]) => ({ agent, picks, rate: comps ? picks / comps : 0 })).sort(by((a) => a.picks)),
    maps: [...maps.values()].sort(by((m) => m.played * 100 + m.picks)),
    comps,
  };
}

/** The tournament as its page shows it. dir: the site's directory (which teams and people have a page here). */
export function mergeTournament(entry, dir = { teams: {}, people: {} }) {
  const { parts = {}, tabs = [], ...main } = entry || {};
  const stages = tabs.filter((t) => parts[t] && !parts[t].stats);
  // the stages on pages of their own come before the main page's (the playoffs)
  const matches = [...stages.flatMap((t) => parts[t].matches || []), ...(main.matches || [])];
  const seen = new Set();
  const standings = [...stages.flatMap((t) => parts[t].standings || []), ...(main.standings || [])].filter((s) => !seen.has(s.title) && seen.add(s.title));
  const statsPart = tabs.find((t) => parts[t] && parts[t].stats);
  const teams = {};
  const addTeam = (name, logo, logoDark) => {
    if (!name) return;
    const old = teams[name] || {};
    teams[name] = { logo: old.logo || logo || "", logoDark: old.logoDark || logoDark || "", href: dir.teams && dir.teams[teamSlug(name)] ? `/team/${teamSlug(name)}` : "" };
  };
  for (const p of main.participants || []) addTeam(p.team, p.logo, p.logoDark);
  for (const s of standings) for (const r of s.rows) addTeam(r.team, r.logo, r.logoDark);
  for (const p of main.placements || []) addTeam(p.team, p.logo, p.logoDark);
  for (const m of matches) { addTeam(m.a); addTeam(m.b); }
  const people = {};
  const addPerson = (name) => { const k = teamSlug(name); if (k && dir.people && dir.people[k]) people[name] = `/player/${k}`; };
  for (const p of main.participants || []) for (const r of p.rosters) for (const x of r.members) addPerson(x.name);
  for (const t of statsPart ? parts[statsPart].stats : []) {
    const i = t.columns.findIndex((c) => /^player$/i.test(c));
    if (i >= 0) for (const r of t.rows) addPerson(r.cells[i]);
  }
  for (const m of matches) for (const g of m.games || []) for (const p of g.players || []) addPerson(p[1]);
  return {
    ...main, complete: !!main.matches, matches, standings, logos: teams, people,
    stats: statsPart ? parts[statsPart].stats : [],
    counted: countStats(matches),
  };
}
