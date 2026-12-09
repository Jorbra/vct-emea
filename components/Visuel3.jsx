"use client";

// Preview "visuel3" (lib/apercu.js): an event's records (closest map, biggest win, longest map, overtimes, deciding maps).
// Rendered for everyone, shown only once the preview is on (globals.css hides it otherwise).

import { useT } from "./lang.jsx";
import { eventRecords } from "../lib/playerstats.js";

export function EventRecords({ state, event }) {
  const tr = useT();
  const r = eventRecords(state, event);
  if (!r) return null;
  const tile = (label, big, small, cls = "") => (
    <div className={"rectile " + cls}>
      <span className="reclabel">{label}</span>
      <b className="recbig">{big}</b>
      {small ? <small>{small}</small> : null}
    </div>
  );
  const vs = (p) => `${p.win} – ${p.lose} · ${p.map}`;
  return (
    <section className="evrecords">
      <h2>{tr("Tournament records")}</h2>
      <div className="recgrid">
        {tile(tr("Closest map"), `${r.closest.hi}–${r.closest.lo}`, vs(r.closest), "close")}
        {tile(tr("Biggest win"), `${r.biggest.hi}–${r.biggest.lo}`, vs(r.biggest), "stomp")}
        {/* the longest map, unless it is the closest one already shown */}
        {(r.longest.id !== r.closest.id || r.longest.map !== r.closest.map) && tile(tr("Longest map"), tr("{n} rounds", { n: r.longest.hi + r.longest.lo }), vs(r.longest))}
        {tile(tr("Overtimes"), String(r.overtime), tr("{n} maps played", { n: r.maps }))}
        {tile(tr("Deciding maps"), String(r.deciders), tr("{n} series", { n: r.series }))}
      </div>
    </section>
  );
}

/** A finished series' tag on its card: "Deciding map" when it went the distance, else "Overtime" when a map did. */
export function SeriesTag({ m, maps }) {
  const tr = useT();
  if (!m || m.sa == null || m.sb == null) return null;
  const decider = m.bo > 1 && m.sa + m.sb === m.bo;
  const ot = (maps || []).some((x) => x && x.a != null && x.b != null && Math.max(x.a, x.b) > 13);
  if (!decider && !ot) return null;
  return <span className={"sertag" + (decider ? " dec" : " ot")}>{decider ? tr("Deciding map") : tr("Went to overtime")}</span>;
}
