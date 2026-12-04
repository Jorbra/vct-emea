// What the phone's home screen widget shows (Scriptable on iPhone, see /widget): the live match with its score, else the next
// match, and the latest result, as a few label/value lines. Public data only. Pure: works from getState().
import { overlayData } from "./overlay.js";
import { makeT, localeOf } from "./i18n.js";
import { widgetScript } from "./widget-script.js";

/** The widget's colours (top, bottom of the gradient), the site's wine red. */
export const WIDGET_COLORS = ["#5c1320", "#140508"];

/** The Scriptable script for this site (the one shared by the four sites). base: the site's address. */
export function vctWidgetScript(base) {
  return widgetScript({ nom: "VCT EMEA", origin: String(base).replace(/\/+$/, ""), path: "/api/widget", couleurs: WIDGET_COLORS });
}

const name = (t) => (t && (t.tag || t.name)) || "TBD";
const full = (t) => (t && t.name) || "TBD";

/** "ven. 5 déc. · 18:00", Paris time. */
export function whenText(at, lang = "fr", now = Date.now()) {
  if (!at) return "";
  const d = new Date(at);
  const locale = localeOf(lang);
  const day = (x) => new Intl.DateTimeFormat(locale, { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(x);
  const time = new Intl.DateTimeFormat(locale, { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(d);
  const tr = makeT(lang);
  if (day(d) === day(new Date(now))) return `${tr("Today")} · ${time}`;
  if (day(d) === day(new Date(now + 86400000))) return `${tr("Tomorrow")} · ${time}`;
  return `${new Intl.DateTimeFormat(locale, { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" }).format(d)} · ${time}`;
}

/** { site, titre, lignes: [{ label, valeur, detail }], lien, maj } for the widget. base: the site's address. */
export function widgetData(state, { base = "", lang = "fr", now = Date.now() } = {}) {
  const tr = makeT(lang);
  const o = overlayData(state, { now });
  const round = (r) => (Array.isArray(r) ? r.map(([k, v]) => tr(k, v)).join(" · ") : r ? tr(String(r)) : "");
  const phase = (m) => [tr(m.eventName), round(m.round)].filter(Boolean).join(" · ");
  const lignes = [];
  let lien = base || "/";
  const live = o.live[0];
  if (live) {
    const map = (live.maps || []).find((x) => !x.done && x.a != null && x.b != null);
    const onMap = map ? `${map.map ? `${map.map} ` : ""}${map.a}–${map.b}` : "";
    lignes.push({ label: tr("Live"), valeur: `${name(live.a)} ${live.sa ?? 0} : ${live.sb ?? 0} ${name(live.b)}`, detail: [onMap, phase(live)].filter(Boolean).join(" · "), live: true, a: full(live.a), b: full(live.b) });
    lien = `${base}/match/${live.event}/${live.id}`;
  }
  const next = o.upcoming.find((m) => !live || m.id !== live.id || m.event !== live.event);
  if (next) {
    lignes.push({ label: tr("Next match"), valeur: `${name(next.a)} vs ${name(next.b)}`, detail: [whenText(next.at, lang, now), phase(next)].filter(Boolean).join(" · "), a: full(next.a), b: full(next.b), at: next.at });
    if (!live) lien = `${base}/match/${next.event}/${next.id}`;
  }
  const last = o.results[0];
  if (last && !live && !next) lien = `${base}/match/${last.event}/${last.id}`;
  if (last) lignes.push({ label: tr("Latest result"), valeur: `${name(last.a)} ${last.sa} : ${last.sb} ${name(last.b)}`, detail: phase(last), a: full(last.a), b: full(last.b) });
  const carte = widgetCard(o, { tr, round, base, lang, now });
  return { site: "VCT EMEA", titre: live ? tr("Live") : "VCT EMEA", lignes, lien, maj: new Date(now).toISOString(), carte };
}

/** A team's short name for the card: its tag, else the initials of a long name of several words ("Aurora Gaming" -> "AG"). */
export function shortName(t) {
  if (!t) return "TBD";
  if (t.tag) return t.tag;
  const n = String(t.name || "TBD").trim();
  const words = n.split(/\s+/).filter(Boolean);
  return n.length > 8 && words.length > 1 ? words.map((w) => w[0]).join("").toUpperCase() : n;
}

/** A team's colour on the widget's background, "rgb(r, g, b)": its logo's main colour, lively but not glaring (grey for a
 * black-and-white logo). fallback when the logo could not be read. Pure. */
export function fondColor(palette, fallback) {
  if (!palette || !palette.primary) return fallback;
  if (palette.mono) return "rgb(70, 74, 84)";
  const [r, g, b] = palette.primary;
  const max = Math.max(r, g, b) || 1;
  // brought to a mid brightness: dark logos lifted, bright ones toned down
  const k = Math.min(2.4, 190 / max);
  return `rgb(${[r, g, b].map((x) => Math.round(Math.min(255, x * k))).join(", ")})`;
}

/** The background picture of the card: the site draws it (each team's colour, its logo, the map). "" for none. */
function fondUrl(m, base, map) {
  if (!base || !m || !m.event || !m.id) return "";
  const q = new URLSearchParams({ e: m.event, id: m.id });
  if (map) q.set("map", map);
  return `${base}/api/widget/fond?${q}`;
}

/** A logo as an absolute address ("/logos/FNC.png" -> "https://site/logos/FNC.png"), "" when there is none or the phone
 * cannot draw it (an SVG). */
function logoUrl(t, base) {
  const l = (t && t.logo) || "";
  if (/\.svg(\?|$)/i.test(l)) return "";
  if (/^https?:\/\//.test(l)) return l;
  return l.startsWith("/") ? `${base}${l}` : "";
}

/**
 * The widget drawn like an app's (the script shared by the four sites): the phase on top, the status on the right, the two
 * tags with their logos, the day and the time (the score during a match), the latest result and one more marker at the bottom.
 */
function widgetCard(o, { tr, round, base, lang, now }) {
  const locale = localeOf(lang);
  const up = (x) => String(x || "").toLocaleUpperCase(locale);
  const live = o.live[0];
  const next = o.upcoming.find((m) => !live || m.id !== live.id || m.event !== live.event);
  const last = o.results[0];
  const m = live || next || last;
  if (!m) return { surtitre: "VCT EMEA", grand: up(tr("No match for now")), couleurs: WIDGET_COLORS };
  const ev = String(tr(m.eventName)).replace(/^(VCT\s+)?EMEA\s+/i, "");
  const score = (x) => `${shortName(x.a)} ${x.sa ?? 0}–${x.sb ?? 0} ${shortName(x.b)}`;
  const paris = (opts) => new Intl.DateTimeFormat(locale, { timeZone: "Europe/Paris", ...opts });
  const day = (at) => {
    const when = whenText(at, lang, now).split(" · ")[0];
    return up(when.replace(/,/g, ""));
  };
  const carte = {
    surtitre: up(`VCT EMEA · ${ev}`),
    sous: round(m.round),
    statut: up(live ? tr("Live") : next ? tr("Next match") : tr("Latest result")),
    grand: `${shortName(m.a)} vs ${shortName(m.b)}`,
    logos: [logoUrl(m.a, base), logoUrl(m.b, base)],
    couleurs: WIDGET_COLORS,
  };
  if (live) {
    carte.statutLive = true;
    // the map being played: its score in big, its name and the series score (maps won) beside it
    const map = (live.maps || []).find((x) => !x.done && x.a != null && x.b != null);
    const serie = `${live.sa ?? 0}–${live.sb ?? 0}`;
    if (map) {
      carte.detail = up([map.map, tr("Series {score}", { score: serie })].filter(Boolean).join(" · "));
      carte.valeur = `${map.a} – ${map.b}`;
    } else {
      carte.detail = up(live.bo ? `BO${live.bo}` : tr("Live"));
      carte.valeur = `${live.sa ?? 0} – ${live.sb ?? 0}`;
    }
  } else if (next) {
    carte.detail = next.at ? day(next.at) : "";
    carte.valeur = next.at ? paris({ hour: "2-digit", minute: "2-digit" }).format(new Date(next.at)) : "";
  } else {
    carte.detail = last.at ? day(last.at) : "";
    carte.valeur = `${last.sa} – ${last.sb}`;
  }
  // the background: the map being played (or the last one played) behind the teams' colours
  const played = (m.maps || []).filter((x) => x.map && x.a != null && x.b != null && (x.done || x.a + x.b > 0));
  const onMap = live ? (live.maps || []).find((x) => !x.done && x.a != null && x.b != null) : null;
  const fond = fondUrl(m, base, (onMap && onMap.map) || (played.length ? played[played.length - 1].map : ""));
  if (fond) { carte.image = fond; carte.couleurs = ["#0b0c10", "#050608"]; }
  if (last && m !== last) carte.basGauche = up(tr("Latest: {score}", { score: score(last) }));
  // one more marker: what comes after the live match, else how many matches are left today
  if (live && next) carte.basDroite = { label: up(tr("After that")), valeur: `${shortName(next.a)} vs ${shortName(next.b)}` };
  else {
    const today = (at) => paris({ year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
    const n = o.upcoming.filter((x) => x.at && today(x.at) === today(now)).length + o.live.length;
    if (n) carte.basDroite = { label: up(tr("Today")), valeur: up(tr(n === 1 ? "{n} match" : "{n} matches", { n })) };
  }
  return carte;
}
