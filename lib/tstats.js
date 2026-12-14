// A tournament's numbers from vlr.gg's tables (mextra.details): players, teams and maps. Read on the server only, kept a minute:
// the tables are big, and the pages get only what they show.
import { eventData, matchesOf } from "./matchlist.js";
import { teamSlug } from "./paths.js";
import { pistolsOf, roundFacts } from "./roundfacts.js";

const KEEP_MS = 300000; // the vlr.gg tables only change after a match: 5 minutes, so that the season is rarely worked out again

/** The tables saved: [{ event, id, details }], for one event or all. */
export function readDetails(db, event = "") {
  const key = `details:${event}`;
  const memo = (globalThis.__tstats ||= {})[key];
  if (memo && Date.now() - memo.at < KEEP_MS) return memo.rows;
  const sql = "SELECT event, id, details FROM mextra WHERE details IS NOT NULL AND details <> 'null'" + (event ? " AND event = ?" : "");
  // the rounds of the matches followed live, for the tables read before they were kept
  const live = {};
  for (const r of db.prepare("SELECT key, json FROM lp_items WHERE kind = 'vlr_live'" + (event ? " AND key LIKE ?" : "")).all(...(event ? [`${event}:%`] : []))) {
    try { live[r.key] = roundsByMap(JSON.parse(r.json)); } catch { /* none */ }
  }
  const rows = (event ? db.prepare(sql).all(event) : db.prepare(sql).all()).map((r) => {
    try { return { event: r.event, id: r.id, details: withRounds(JSON.parse(r.details), live[`${r.event}:${r.id}`] || {}) }; } catch { return null; }
  }).filter((r) => r && r.details && (r.details.all || []).length);
  globalThis.__tstats[key] = { at: Date.now(), rows };
  return rows;
}

/** The event whose latest match (its time already past) is the most recent; the first one when none has a time. */
export function latestEvent(events, times, now) {
  const last = (e) => Math.max(0, ...Object.values((times || {})[e] || {}).map((t) => Date.parse(t)).filter((t) => t <= now));
  let best = events[0] || "";
  for (const e of events) if (last(e) > last(best)) best = e;
  return best;
}

/** The events that have tables. */
export const eventsWithDetails = (db) => db.prepare("SELECT DISTINCT event FROM mextra WHERE details IS NOT NULL AND details <> 'null'").all().map((r) => r.event);

/** One match's table, for its window. */
export function detailsOf(db, event, id) {
  const r = db.prepare("SELECT details FROM mextra WHERE event = ? AND id = ?").get(event, id);
  let d;
  try { d = r ? JSON.parse(r.details) : null; } catch { return null; }
  return d ? withRounds(d, liveRounds(db, `${event}:${id}`)) : d;
}

/** The rounds kept from the live follow-up of a match, map by map: { Lotus: ["ate", …] } (a table read before PARSE_VER 4 has none). */
function liveRounds(db, key) {
  const r = db.prepare("SELECT json FROM lp_items WHERE kind = 'vlr_live' AND key = ?").get(key);
  if (!r) return {};
  try { return roundsByMap(JSON.parse(r.json)); } catch { return {}; }
}
const roundsByMap = (v) => Object.fromEntries(((v && v.maps) || []).filter((m) => m && m.map && (m.rnd || []).length).map((m) => [m.map, m.rnd]));

/** The table with each map's rounds: its own, else those of the live follow-up when they add up to the map's score. */
export function withRounds(d, live) {
  if (!d || !Array.isArray(d.maps)) return d;
  return { ...d, maps: d.maps.map((m) => {
    if ((m.rnd || []).length) return m;
    const rnd = live[m.map];
    const fits = rnd && rnd.filter((x) => x[0] === "a").length === m.a && rnd.filter((x) => x[0] === "b").length === m.b;
    return fits ? { ...m, rnd } : m;
  }) };
}

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Everything at once: { players: [...], teams: { slug: {...} }, maps: [...], byPlayer: { slug: [matches] } }.
 * Averages are per map played; K/D from the totals.
 */
export function tournamentStats(state, entries) {
  // the same tables give the same numbers: kept as long as the tables are, and a minute at most when only the state
  // was read again (it is, every few seconds, for the live scores, without changing these numbers)
  const memo = (globalThis.__tstatsOut ||= new WeakMap()).get(entries);
  if (memo && (memo.state === state || Date.now() - memo.at < KEEP_MS)) return memo.out;
  const out = computeStats(state, entries);
  globalThis.__tstatsOut.set(entries, { state, out, at: Date.now() });
  return out;
}

function computeStats(state, entries) {
  const matchOf = {};
  for (const event of [...new Set(entries.map((e) => e.event))]) {
    for (const m of matchesOf(event, eventData(state, event))) matchOf[`${event}:${m.id}`] = m;
  }
  const players = new Map();
  const teams = new Map();
  const maps = new Map();
  const byPlayer = {};
  const avg = (o, k, v) => { if (v != null) { o[`${k}Sum`] = (o[`${k}Sum`] || 0) + v; o[`${k}N`] = (o[`${k}N`] || 0) + 1; } };
  for (const { event, id, details } of entries) {
    const m = matchOf[`${event}:${id}`];
    if (!m || !m.a || !m.b) continue;
    const team = { a: m.a.name, b: m.b.name };
    const won = m.win;
    for (const mp of details.maps || []) {
      const mm = maps.get(mp.map) || { map: mp.map, played: 0, diffSum: 0, closest: null, overtime: 0, atk: 0, def: 0 };
      if (Array.isArray(mp.t) && Array.isArray(mp.ct)) { mm.atk += mp.t[0] + mp.t[1]; mm.def += mp.ct[0] + mp.ct[1]; }
      mm.played += 1;
      mm.diffSum += Math.abs(mp.a - mp.b);
      if (mp.a + mp.b > 24) mm.overtime += 1;
      if (!mm.closest || Math.abs(mp.a - mp.b) < Math.abs(mm.closest.a - mm.closest.b)) mm.closest = { a: mp.a, b: mp.b, ta: team.a, tb: team.b, event, id };
      maps.set(mp.map, mm);
      for (const side of ["a", "b"]) {
        const key = teamSlug(team[side]);
        const t = teams.get(key) || { name: team[side], maps: 0, mapsWon: 0, roundsW: 0, roundsL: 0, byMap: {} };
        const mine = side === "a" ? mp.a : mp.b;
        const theirs = side === "a" ? mp.b : mp.a;
        t.maps += 1;
        t.roundsW += mine;
        t.roundsL += theirs;
        if (mine > theirs) t.mapsWon += 1;
        // the pistol rounds (1 and 13), for the maps whose rounds are known
        const pist = pistolsOf([mp.rnd || []], side);
        t.pistolW = (t.pistolW || 0) + pist.won;
        t.pistolN = (t.pistolN || 0) + pist.played;
        const bm = t.byMap[mp.map] || { played: 0, won: 0 };
        bm.played += 1;
        if (mine > theirs) bm.won += 1;
        t.byMap[mp.map] = bm;
        teams.set(key, t);
      }
      for (const r of mp.rows || []) {
        if (!r.side) continue;
        const key = teamSlug(r.name);
        const p = players.get(key) || { name: r.name, cc: r.cc || "", team: "", maps: 0, k: 0, d: 0, a: 0, fk: 0, fd: 0, agents: {} };
        p.team = team[r.side];
        p.cc = p.cc || r.cc || "";
        p.maps += 1;
        for (const k of ["k", "d", "a", "fk", "fd"]) p[k] += r[k] || 0;
        for (const k of ["r", "acs", "kast", "adr", "hs"]) avg(p, k, r[k]);
        for (const ag of r.agents || []) p.agents[ag] = (p.agents[ag] || 0) + 1;
        players.set(key, p);
      }
    }
    for (const r of details.all || []) {
      if (!r.side) continue;
      const key = teamSlug(r.name);
      (byPlayer[key] ||= []).push({
        event, id, round: m.round, team: team[r.side], opponent: r.side === "a" ? team.b : team.a, won: won === r.side,
        score: r.side === "a" ? [m.sa, m.sb] : [m.sb, m.sa], r: r.r, acs: r.acs, k: r.k, d: r.d, a: r.a, kast: r.kast, adr: r.adr, hs: r.hs, agents: r.agents || [],
      });
    }
  }
  const mean = (p, k, f = round1) => (p[`${k}N`] ? f(p[`${k}Sum`] / p[`${k}N`]) : null);
  const playerList = [...players.entries()].map(([slug, p]) => ({
    slug, name: p.name, cc: p.cc, team: p.team, maps: p.maps, r: mean(p, "r", round2), acs: mean(p, "acs", Math.round), kd: p.d ? round2(p.k / p.d) : p.k,
    kast: mean(p, "kast", Math.round), adr: mean(p, "adr", Math.round), hs: mean(p, "hs", Math.round), k: p.k, d: p.d, a: p.a, fk: p.fk, fd: p.fd,
    agents: Object.entries(p.agents).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([name, n]) => ({ name, n })),
  }));
  const teamOut = {};
  // the players grouped by team once (looking through every player for each team took a second on a full season)
  const ofTeam = new Map();
  for (const p of playerList) {
    if (p.maps < 2) continue;
    const k = teamSlug(p.team);
    if (!ofTeam.has(k)) ofTeam.set(k, []);
    ofTeam.get(k).push(p);
  }
  for (const [slug, t] of teams) {
    const best = (ofTeam.get(slug) || []).slice().sort((x, y) => (y.r || 0) - (x.r || 0)).slice(0, 3);
    teamOut[slug] = { ...t, byMap: Object.entries(t.byMap).map(([map, v]) => ({ map, ...v })).sort((x, y) => y.played - x.played || x.map.localeCompare(y.map)), best };
  }
  const mapList = [...maps.values()].map((m) => ({ map: m.map, played: m.played, diff: round1(m.diffSum / m.played), overtime: m.overtime, closest: m.closest, attack: m.atk + m.def ? Math.round((m.atk / (m.atk + m.def)) * 100) : null })).sort((x, y) => y.played - x.played);
  return { players: playerList, teams: teamOut, maps: mapList, byPlayer };
}

/** A tournament's numbers for one player: { maps, r, acs, kd, kast, adr, hs, agents, matches } or null. */
export function playerTournament(stats, slug) {
  const p = stats.players.find((x) => x.slug === slug);
  if (!p) return null;
  return { ...p, matches: (stats.byPlayer[slug] || []).slice().reverse() };
}

/**
 * One map across a tournament (or all): { map, played, diff, overtime, attack (share of rounds won on attack, or null), teams, players, closest }.
 * teams: those with 2 maps there at least, best win rate first; players: 2 maps there at least, best rating first.
 */
export function mapCard(state, entries, map) {
  const want = String(map || "").toLowerCase();
  const stats = tournamentStats(state, entries);
  const m = stats.maps.find((x) => x.map.toLowerCase() === want);
  if (!m) return null;
  let atk = 0;
  let def = 0;
  const players = new Map();
  const pist = halfPistols([]);
  for (const { details } of entries) {
    for (const mp of details.maps || []) {
      if (String(mp.map).toLowerCase() !== want) continue;
      if (Array.isArray(mp.t) && Array.isArray(mp.ct)) { atk += mp.t[0] + mp.t[1]; def += mp.ct[0] + mp.ct[1]; }
      halfPistols(mp.rnd, pist);
      for (const r of mp.rows || []) {
        if (!r.side) continue;
        const key = teamSlug(r.name);
        const p = players.get(key) || { slug: key, name: r.name, cc: r.cc || "", maps: 0, rSum: 0, rN: 0, acsSum: 0, acsN: 0, k: 0, d: 0 };
        p.maps += 1;
        if (r.r != null) { p.rSum += r.r; p.rN += 1; }
        if (r.acs != null) { p.acsSum += r.acs; p.acsN += 1; }
        p.k += r.k || 0;
        p.d += r.d || 0;
        players.set(key, p);
      }
    }
  }
  const teams = Object.entries(stats.teams).map(([slug, t]) => {
    const b = t.byMap.find((x) => x.map.toLowerCase() === want);
    return b ? { slug, name: t.name, played: b.played, won: b.won } : null;
  }).filter((t) => t && t.played >= 2).sort((x, y) => y.won / y.played - x.won / x.played || y.played - x.played).slice(0, 10);
  const best = [...players.values()].filter((p) => p.maps >= 2).map((p) => ({
    slug: p.slug, name: p.name, cc: p.cc, maps: p.maps, r: p.rN ? round2(p.rSum / p.rN) : null, acs: p.acsN ? Math.round(p.acsSum / p.acsN) : null, kd: p.d ? round2(p.k / p.d) : p.k,
  })).sort((x, y) => (y.r || 0) - (x.r || 0)).slice(0, 10);
  const pct = (w, n) => (n ? Math.round((w / n) * 100) : null);
  return { ...m, attack: atk + def ? Math.round((atk / (atk + def)) * 100) : null, sided: atk + def, teams, players: best, pistolHalf: pct(pist.half, pist.n), pistolBonus: pct(pist.bonus, pist.n), pistols: pist.n };
}

/**
 * Each half's pistol round of a map's rounds, added to `acc`: n (halves with their 12 rounds known), half (the pistol's winner
 * took the half too: 7 rounds or more of 12), bonus (and the round after it).
 */
export function halfPistols(rnd, acc = { n: 0, half: 0, bonus: 0 }) {
  const list = rnd || [];
  for (const start of [0, 12]) {
    const half = list.slice(start, start + 12);
    if (half.length < 12) continue;
    const side = half[0][0];
    acc.n += 1;
    if (half.filter((r) => r[0] === side).length >= 7) acc.half += 1;
    if (half[1][0] === side) acc.bonus += 1;
  }
  return acc;
}

const agentName = (a) => String(a || "").charAt(0).toUpperCase() + String(a || "").slice(1);

/**
 * What the per-map tables add: agents (picks, maps won, best players), each team's compositions per map, the compositions per map,
 * and the records. Kept as long as the tables are, like tournamentStats.
 */
export function extraStats(state, entries) {
  const memo = (globalThis.__tstatsExtra ||= new WeakMap()).get(entries);
  if (memo && (memo.state === state || Date.now() - memo.at < KEEP_MS)) return memo.out;
  const matchOf = {};
  for (const event of [...new Set(entries.map((e) => e.event))]) for (const m of matchesOf(event, eventData(state, event))) matchOf[`${event}:${m.id}`] = m;
  const agents = new Map();
  const teamComps = {};
  const mapComps = {};
  const rec = { acs: [], kills: [], long: [], blowout: [], comeback: [], inMap: [] };
  for (const { event, id, details } of entries) {
    const m = matchOf[`${event}:${id}`];
    if (!m || !m.a || !m.b) continue;
    const team = { a: m.a.name, b: m.b.name };
    const maps = details.maps || [];
    maps.forEach((mp, i) => {
      const winner = mp.a > mp.b ? "a" : mp.b > mp.a ? "b" : "";
      rec.long.push({ event, id, map: mp.map, a: team.a, b: team.b, sa: mp.a, sb: mp.b, rounds: mp.a + mp.b });
      if (winner) rec.blowout.push({ event, id, map: mp.map, winner: team[winner], loser: team[winner === "a" ? "b" : "a"], w: Math.max(mp.a, mp.b), l: Math.min(mp.a, mp.b) });
      // a map won from far behind (its rounds known)
      const f = roundFacts(mp.rnd);
      if (f && f.comeback) rec.inMap.push({ event, id, map: mp.map, winner: team[f.comeback.side], loser: team[f.comeback.side === "a" ? "b" : "a"], down: f.comeback.down, w: Math.max(mp.a, mp.b), l: Math.min(mp.a, mp.b) });
      for (const side of ["a", "b"]) {
        const rows = (mp.rows || []).filter((r) => r.side === side);
        const comp = rows.map((r) => (r.agents || [])[0]).filter(Boolean).sort();
        if (comp.length === 5) {
          const key = comp.join(",");
          const won = winner === side;
          const tk = teamSlug(team[side]);
          const tc = ((teamComps[tk] ||= {})[`${mp.map}|${key}`] ||= { map: mp.map, agents: comp, played: 0, won: 0 });
          tc.played += 1; if (won) tc.won += 1;
          const mc = ((mapComps[mp.map.toLowerCase()] ||= {})[key] ||= { agents: comp, played: 0, won: 0 });
          mc.played += 1; if (won) mc.won += 1;
        }
        for (const r of rows) {
          const ag = (r.agents || [])[0];
          if (ag) {
            const x = agents.get(ag) || { agent: ag, picks: 0, wins: 0, players: new Map() };
            x.picks += 1; if (winner === side) x.wins += 1;
            const pk = teamSlug(r.name);
            const p = x.players.get(pk) || { slug: pk, name: r.name, maps: 0, rSum: 0, rN: 0, acsSum: 0, acsN: 0 };
            p.maps += 1; if (r.r != null) { p.rSum += r.r; p.rN += 1; } if (r.acs != null) { p.acsSum += r.acs; p.acsN += 1; }
            x.players.set(pk, p);
            agents.set(ag, x);
          }
          if (r.acs != null) rec.acs.push({ event, id, map: mp.map, name: r.name, slug: teamSlug(r.name), team: team[side], value: r.acs });
          if (r.k != null) rec.kills.push({ event, id, map: mp.map, name: r.name, slug: teamSlug(r.name), team: team[side], value: r.k });
        }
      }
      // a series won after losing its first map
      if (i === 0 && winner && m.win && m.win !== winner && maps.length >= 2) rec.comeback.push({ event, id, winner: team[m.win], loser: team[winner], sa: m.win === "a" ? m.sa : m.sb, sb: m.win === "a" ? m.sb : m.sa });
    });
  }
  const top = (list, by, n = 5) => [...list].sort(by).slice(0, n);
  const agentList = [...agents.values()].map((x) => ({
    agent: x.agent, name: agentName(x.agent), picks: x.picks, wins: x.wins, pct: Math.round((x.wins / x.picks) * 100),
    best: [...x.players.values()].filter((p) => p.maps >= 2).map((p) => ({ slug: p.slug, name: p.name, maps: p.maps, r: p.rN ? round2(p.rSum / p.rN) : null, acs: p.acsN ? Math.round(p.acsSum / p.acsN) : null }))
      .sort((a, b) => (b.r || 0) - (a.r || 0)).slice(0, 3),
  })).sort((a, b) => b.picks - a.picks);
  const out = {
    agents: agentList,
    teamComps: Object.fromEntries(Object.entries(teamComps).map(([k, v]) => [k, Object.values(v).sort((a, b) => a.map.localeCompare(b.map) || b.played - a.played)])),
    mapComps: Object.fromEntries(Object.entries(mapComps).map(([k, v]) => [k, Object.values(v).sort((a, b) => b.played - a.played || b.won - a.won).slice(0, 8)])),
    records: {
      acs: top(rec.acs, (a, b) => b.value - a.value),
      kills: top(rec.kills, (a, b) => b.value - a.value),
      long: top(rec.long, (a, b) => b.rounds - a.rounds),
      blowout: top(rec.blowout, (a, b) => b.w - b.l - (a.w - a.l) || a.l - b.l),
      comeback: rec.comeback.slice(-10).reverse(),
      inMap: top(rec.inMap, (a, b) => b.down - a.down || a.l - b.l),
    },
  };
  globalThis.__tstatsExtra.set(entries, { state, out, at: Date.now() });
  return out;
}
