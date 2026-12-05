"use client";

// Preview "visuel2" (lib/apercu.js): the score of a map round after round as a curve, the power ranking's podium, the bars in
// each team's colour. Rendered for everyone, shown only once the preview is on (globals.css hides them otherwise).

import { useT } from "./lang.jsx";
import { Crest } from "./Crest.jsx";
import { useTeamColor } from "./visual.jsx";

const short = (t) => (t && (t.tag || t.name)) || "";

/**
 * A map's score round after round: the gap between the two teams (above the middle line: the first team ahead, below: the
 * second), the halves and overtime marked. rnd: the rounds as RoundStrip has them ("a…" / "b…" for who won each one).
 */
export function ScoreWorm({ rnd, a, b }) {
  const tr = useT();
  const list = rnd || [];
  if (list.length < 2) return null;
  let gap = 0;
  const pts = [0, ...list.map((r) => (gap += r[0] === "a" ? 1 : -1))];
  const top = Math.max(3, ...pts.map(Math.abs));
  const W = 600;
  const H = 120;
  const x = (i) => (i / (pts.length - 1)) * W;
  const y = (v) => H / 2 - (v / top) * (H / 2 - 8);
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H / 2} L0,${H / 2} Z`;
  const best = pts.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
  const marks = [12, 24].filter((n) => n < pts.length - 1);
  return (
    <figure className="worm" aria-label={tr("Score round after round")}>
      <figcaption className="wormhead">
        <span className="wa">{short(a)} ▲</span>
        <b>{tr("Score round after round")}</b>
        <span className="wb">▼ {short(b)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={tr("Biggest lead: {team}, {n} rounds", { team: short(best >= 0 ? a : b), n: Math.abs(best) })}>
        <defs>
          <clipPath id="wormtop"><rect x="0" y="0" width={W} height={H / 2} /></clipPath>
          <clipPath id="wormlow"><rect x="0" y={H / 2} width={W} height={H / 2} /></clipPath>
        </defs>
        <line className="wmid" x1="0" y1={H / 2} x2={W} y2={H / 2} />
        {marks.map((n) => <line key={n} className="whalf" x1={x(n)} y1="0" x2={x(n)} y2={H} />)}
        <path className="wfill a" d={area} clipPath="url(#wormtop)" />
        <path className="wfill b" d={area} clipPath="url(#wormlow)" />
        <path className="wline" d={line} pathLength="1" />
      </svg>
      <div className="wormfoot">
        <span>1</span>
        {marks.map((n) => <span key={n} style={{ left: `${(n / (pts.length - 1)) * 100}%` }}>{n === 12 ? tr("Half time") : tr("OT")}</span>)}
        <span>{list.length}</span>
      </div>
    </figure>
  );
}

/** One of the three teams on the power ranking's podium, in its colour. */
function Step({ t, place }) {
  const color = useTeamColor(t.logo);
  return (
    <a className={`ppstep p${place}`} href={`/team/${t.slug}`} style={color ? { "--tc": color } : undefined}>
      <span className="ppmedal" aria-hidden="true">{["🥇", "🥈", "🥉"][place - 1]}</span>
      <Crest team={t} />
      <b className="ppname">{t.name}</b>
      <span className="pprate">{t.rating}</span>
      <span className="pprec">{t.w}–{t.l}</span>
      <span className="ppblock" aria-hidden="true">{place}</span>
    </a>
  );
}

/** The power ranking's top three on a podium (second, first, third from left to right). */
export function PowerPodium({ rows }) {
  const tr = useT();
  if (!rows || rows.length < 3) return null;
  return (
    <section className="powpodium" aria-label={tr("Podium")}>
      <Step t={rows[1]} place={2} />
      <Step t={rows[0]} place={1} />
      <Step t={rows[2]} place={3} />
    </section>
  );
}

/** A power ranking row's bar, in its team's colour. */
export function PowerBar({ t, width }) {
  const color = useTeamColor(t.logo);
  return <span className="pbar" aria-hidden="true"><b style={{ width: `${width}%`, ...(color ? { "--tc": color } : {}) }} /></span>;
}
