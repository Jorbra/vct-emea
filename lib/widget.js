// What the phone's home screen widget shows (Scriptable on iPhone, see /widget): the live match with its score, else the next
// match, and the latest result, as a few label/value lines. Public data only. Pure: works from getState().
import { overlayData } from "./overlay.js";
import { makeT, localeOf } from "./i18n.js";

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
    lignes.push({ label: tr("Live"), valeur: `${name(live.a)} ${live.sa ?? 0} : ${live.sb ?? 0} ${name(live.b)}`, detail: phase(live), live: true, a: full(live.a), b: full(live.b) });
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
  return { site: "VCT EMEA", titre: live ? tr("Live") : "VCT EMEA", lignes, lien, maj: new Date(now).toISOString() };
}
