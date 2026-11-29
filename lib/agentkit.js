// Every agent with its role and its four abilities, for the table of agents (/agent?vue=competences).
// The base is the copy kept in the repository (lib/valorant-assets.json, lib/valorant-abilities.json). valorant-api.com is read
// again at most once a day (from the tick) and its copy is kept in the kv table, so a new agent or a changed ability shows
// without a new deployment, and a visit never waits on valorant-api.com. Server only.
import RAW from "./valorant-assets.json" with { type: "json" };
import LOCAL from "./valorant-local.json" with { type: "json" };
import FILE from "./valorant-abilities.json" with { type: "json" };
import { abilitiesWithLocal, withLocal } from "./assetmerge.js";
import { getDb } from "./db.js";

const ASSETS = withLocal(RAW, LOCAL);
const KV = "valapi:agents";
const DAY = 24 * 3600 * 1000;
const API = "https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=";
const SLOTS = ["Grenade", "Ability1", "Ability2", "Ultimate"];
const ROLES = ["Duelist", "Initiator", "Controller", "Sentinel"];

export const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");

// what starts a sentence about the keys: « Équipez-vous de… », « TIREZ pour… », « FIRE to… »
const EQUIP = /^(EQUIP|ÉQUIPE|EQUIPE)/i;
const LEAD = /^(?:(?:ALT\s+)?FIRE|RE-?USE|REUSE|REACTIVATE|RELOAD|USE|PRESS|HOLD(?:\s+FIRE)?|ACTIVATE|INTERACT|RELEASE|AIM|TIREZ|TIR|UTILISEZ\s+(?:le\s+)?TIR\s+SECONDAIRE|MAINTENEZ(?:\s+le\s+TIR)?|RÉACTIVEZ|REACTIVEZ|INTERAGISSEZ|APPUYEZ|ACTIVEZ|RELÂCHEZ|VISEZ)(?:\s+\S+){0,2}?\s+(?:pour|to)\s+/iu;
const lower = (s) => s.replace(/(?<!\p{L})(\p{Lu}[\p{Lu}'’-]{2,})(?!\p{L})/gu, (w) => w.toLowerCase());
// a sentence on how to aim, turn or stop it, not on what it does
const STEER = /(faire pivoter|faire une rotation|changer la direction|ajuster la distance|courber|guider dans la direction|diriger vers votre réticule|dirigeant avec votre réticule|faire tomber prématurément|pour annuler|annuler prématurément|quitter prématurément|mettre fin|to rotate|change the direction|adjust the distance|curve|steer|guide it|drop it early|to cancel|cancel early|exit early|end the)/i;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** An ability's text in a sentence or two (140 characters at most): what it does, without the keys to press. Pure. */
export function shortText(text, max = 140) {
  const plain = String(text || "").replace(/<[^>]*>/g, "").replace(/\r/g, "").replace(/[ \t]+/g, " ");
  const sentences = plain.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  const said = [];
  for (const s of sentences) {
    if (EQUIP.test(s) || STEER.test(s)) continue;
    const m = s.match(LEAD);
    const t = m ? s.slice(m[0].length) : s;
    // « Tirez pour le lancer » says nothing once the key is gone
    if (m && t.length < 30) continue;
    said.push(cap(lower(t)));
  }
  const pick = said.length ? said : sentences.slice(0, 1).map((x) => cap(lower(x)));
  let out = "";
  for (const s of pick) {
    if (!out) out = s;
    else if (out.length < 65 || (out.length < 70 && out.length + 1 + s.length <= max)) out += " " + s;
    else break;
  }
  if (out.length > max) out = out.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "…";
  return out;
}

// the abilities whose game text only says which keys to press: their short text written by hand ("agent:slot")
export const SHORT = {
  "chamber:Ability1": { fr: "Pistolet lourd et précis, avec lunette ; chaque balle se paie en crédits.", en: "A precise heavy pistol with a scope; each bullet costs credits." },
  "brimstone:Ability2": { fr: "Poser des fumigènes à distance depuis une carte tactique.", en: "Drop long-range smokes from a tactical map." },
  "miks:Ability2": { fr: "Poser des fumigènes à distance depuis une carte tactique.", en: "Drop smokes from a tactical map." },
  "harbor:Ability2": { fr: "Lancer un fumigène à distance depuis la vue des profondeurs.", en: "Cast a smoke from afar through The Deep." },
  "omen:Ability2": { fr: "Lancer un fumigène à distance depuis la vision des ombres.", en: "Cast a smoke from afar through Shadow Vision." },
  "waylay:Ability1": { fr: "Se ruer en avant deux fois ; seule la première ruée peut partir vers le haut.", en: "Dash forward twice; only the first dash can launch upward." },
};

/** valorant-api.com's agents in two languages, made into the kept form: { key: { name, role, icon, color, abilities } }. Pure. */
export function fromApi(en, fr) {
  const frBy = new Map((fr || []).map((a) => [a.uuid, a]));
  const out = {};
  for (const a of en || []) {
    if (!a || !a.isPlayableCharacter && a.isPlayableCharacter !== undefined) continue;
    const k = norm(a.displayName);
    if (!k) continue;
    const f = frBy.get(a.uuid) || {};
    const fab = new Map(((f.abilities) || []).map((x) => [x.slot, x]));
    out[k] = {
      name: a.displayName,
      role: (a.role && a.role.displayName) || "",
      icon: a.displayIcon || "",
      color: a.backgroundGradientColors && a.backgroundGradientColors[0] ? "#" + String(a.backgroundGradientColors[0]).slice(0, 6) : "",
      abilities: (a.abilities || []).filter((x) => SLOTS.includes(x.slot)).map((x) => {
        const y = fab.get(x.slot) || {};
        return { slot: x.slot, icon: x.displayIcon || "", en: { name: x.displayName || "", text: x.description || "" }, fr: { name: y.displayName || x.displayName || "", text: y.description || x.description || "" } };
      }),
    };
  }
  return out;
}

function kept(db) {
  try {
    const r = db.prepare("SELECT value FROM kv WHERE key = ?").get(KV);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}

/** Reads valorant-api.com again when the kept copy is a day old (or a failed try an hour old). Never throws. */
export async function agentKitIfDue(now = Date.now(), { db = getDb(), fetcher = (...x) => fetch(...x) } = {}) {
  try {
    const k = kept(db);
    if (k && now - (k.at || 0) < DAY && !(k.failed && now - (k.tried || 0) >= 3600 * 1000)) return false;
    if (k && k.failed && now - (k.tried || 0) < 3600 * 1000) return false;
    const save = (v) => db.prepare("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(KV, JSON.stringify(v));
    const get = async (lang) => {
      const r = await fetcher(API + lang, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      return j && Array.isArray(j.data) ? j.data : [];
    };
    try {
      const [en, fr] = await Promise.all([get("en-US"), get("fr-FR")]);
      const agents = fromApi(en, fr);
      if (Object.keys(agents).length < 10) throw new Error("too few agents");
      save({ at: now, agents });
      return true;
    } catch (e) {
      save({ ...(k || {}), failed: true, tried: now });
      console.log(`[agents] valorant-api.com: ${e.message}`);
      return false;
    }
  } catch (e) {
    console.log(`[agents] ${e.message}`);
    return false;
  }
}

/** Every agent, by role then name: [{ key, name, role, color, icon, abilities: [{ slot, icon, en: { name, text, short }, fr }] }].
 * The kept copy of valorant-api.com wins over the repository's file; each ability keeps its light icon where one exists. */
export function agentKit(db = getDb()) {
  const live = (kept(db) || {}).agents || {};
  const keys = new Set([...Object.keys(ASSETS.agents || {}), ...Object.keys(live)]);
  const list = [];
  for (const k of keys) {
    const a = ASSETS.agents[k] || {};
    const l = live[k] || {};
    const local = LOCAL.abilities && LOCAL.abilities[k];
    const raw = (l.abilities && l.abilities.length ? l.abilities : FILE.agents[k]) || [];
    const abilities = abilitiesWithLocal(raw.filter((x) => SLOTS.includes(x.slot)), local)
      .sort((x, y) => SLOTS.indexOf(x.slot) - SLOTS.indexOf(y.slot))
      .map((x) => ({ slot: x.slot, icon: x.icon, en: { ...x.en, short: (SHORT[k + ":" + x.slot] || {}).en || shortText(x.en && x.en.text) }, fr: { ...x.fr, short: (SHORT[k + ":" + x.slot] || {}).fr || shortText(x.fr && x.fr.text) } }));
    const name = a.name || l.name;
    if (!name || !abilities.length) continue;
    list.push({ key: k, name, role: a.role || l.role || "", color: a.color || l.color || "", icon: a.icon || l.icon || "", abilities });
  }
  const r = (x) => (ROLES.indexOf(x) < 0 ? 9 : ROLES.indexOf(x));
  return list.sort((x, y) => r(x.role) - r(y.role) || x.name.localeCompare(y.name));
}

/** The table of agents: each agent with its abilities' short texts (both languages) and the site's numbers when it was played:
 * picks, share of the teams (%), maps won (%), the maps where it is picked the most. Unplayed agents come with picks 0. */
export async function agentTable(db = getDb()) {
  const { agentsOverview } = await import("./agentpage.js");
  const { readDetails } = await import("./tstats.js");
  const played = new Map(agentsOverview(db).map((a) => [a.key, a]));
  // each map's teams that showed their agents, and each agent's picks there
  const games = {};
  const picks = {};
  for (const { details } of readDetails(db, "")) {
    for (const mp of (details && details.maps) || []) {
      if (!mp.map) continue;
      const sides = { a: new Set(), b: new Set() };
      for (const r of mp.rows || []) for (const x of r.agents || []) if (sides[r.side]) sides[r.side].add(norm(x));
      for (const side of ["a", "b"]) {
        if (!sides[side].size) continue;
        games[mp.map] = (games[mp.map] || 0) + 1;
        for (const k of sides[side]) ((picks[k] ||= {})[mp.map] = (picks[k][mp.map] || 0) + 1);
      }
    }
  }
  return agentKit(db).map((a) => {
    const p = played.get(a.key);
    // the maps where it is picked by the biggest share of the teams (2 games there at least)
    const maps = Object.entries(picks[a.key] || {}).filter(([map]) => games[map] >= 2)
      .map(([map, n]) => ({ map, pct: Math.round((n / games[map]) * 100) })).sort((x, y) => y.pct - x.pct).slice(0, 3);
    return {
      key: a.key, name: a.name, role: a.role, color: a.color, icon: a.icon,
      abilities: a.abilities.map((x) => ({ slot: x.slot, icon: x.icon, fr: { name: x.fr.name, short: x.fr.short }, en: { name: x.en.name, short: x.en.short } })),
      picks: p ? p.picks : 0, share: p ? p.share : 0, pct: p ? p.pct : null, maps,
    };
  });
}
