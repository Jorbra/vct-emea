"use client";

// The Game Changers EMEA 2027 season (lib/gcseason.js): the diagram on a computer, month by month on a phone.
// Shows only with html[data-ft~="gcsaison"] (lib/apercu.js).
import { useT } from "./lang.jsx";
import { useFt } from "./Maj40Bits.jsx";
import { stepHref, stepOf } from "../lib/season27.js";
import { GC_EVENTS, GC_MOVES, GC_ROWS, gcByMonth } from "../lib/gcseason.js";

const M = 144; // a month's width
const TOP = [64, 184, 300, 432, 546]; // each row's boxes
const HIGH = [88, 88, 86, 34, 66];
const LINES = [52, 174, 290, 406, 522, 638];
const X = (e) => e.x * M;
const byId = Object.fromEntries(GC_EVENTS.map((e) => [e.id, e]));

// The arrows, drawn by hand so that they go round the boxes: points, colour, then the label's place.
const ARROWS = [
  { m: ["", "kick"], c: "ko", p: "114,18 114,58", at: [107, 44, "end"] },
  { m: ["", "g1"], c: "s1", p: "325,18 325,58", at: [318, 44, "end"] },
  { m: ["", "gcc"], c: "gcc", p: "1304,18 1304,58", at: [1296, 44, "end"] },
  { m: ["kick", "g1"], c: "s1", p: "164,108 266,108", at: [214, 98] },
  { m: ["g1", "po1"], c: "s1", p: "384,96 503,96", at: [443, 86] },
  { m: ["g1", "pi1"], c: "s1", p: "384,138 452,138 452,178", at: [446, 163, "end"] },
  { m: ["pi1", "po1"], c: "s1", p: "503,200 552,200 552,158", at: [560, 184, "start"] },
  { m: ["pi1", "g2"], c: "s2", p: "503,222 776,222 776,158", at: [768, 184, "end"] },
  { m: ["po1", "g2"], c: "s2", p: "599,108 716,108", at: [656, 98] },
  { m: ["g2", "po2"], c: "s2", p: "835,96 972,96", at: [902, 86] },
  { m: ["g2", "pi2"], c: "s2", p: "835,138 903,138 903,178", at: [897, 163, "end"] },
  { m: ["pi2", "po2"], c: "s2", p: "956,228 1060,228 1060,158", at: [1052, 196, "end"] },
  { m: ["po2", "gcc"], c: "gcc", p: "1148,108 1231,108", at: [1188, 98] },
  { m: ["c1", "pi1"], c: "s1", p: "221,296 221,236 396,236", at: [300, 226], cups: true },
  { c: "s1", p: "339,296 339,236", plain: true },
  { c: "s2", p: "473,296 473,282 647,282", plain: true },
  { m: ["c4", "pi2"], c: "s2", p: "647,296 647,256 848,256", at: [715, 246], cups: true },
  { c: "s2", p: "793,296 793,256", plain: true },
  { m: ["r1", "pi1"], c: "s1", p: "392,428 392,284 452,284 452,278", at: [384, 424, "end"] },
  { m: ["r2", "pi2"], c: "s2", p: "846,428 846,284 903,284 903,278", at: [838, 424, "end"] },
];

/** Words on lines of at most max letters. */
function wrap(text, max) {
  const out = [];
  for (const w of text.split(" ")) {
    const last = out[out.length - 1];
    if (last != null && (last + " " + w).length <= max) out[out.length - 1] = last + " " + w; else out.push(w);
  }
  return out;
}

function Box({ e, tr, href }) {
  const w = e.w * M, h = HIGH[e.row], x = X(e), y = TOP[e.row];
  const big = e.row === 3 ? [tr(e.name)] : [...(e.stage ? [tr("Stage {n}", { n: e.stage })] : []), ...wrap(tr(e.name), Math.max(5, Math.floor(w / 11)))];
  const longest = Math.max(...big.map((l) => l.length));
  const size = Math.min(e.row === 3 ? 17 : 18, (w - 10) / (longest * 0.66), (h - (e.teams ? 20 : 8)) / (big.length * 1.12));
  const step = size * 1.12, tall = big.length * step + (e.teams ? 15 : 0);
  const box = (
    <g className={"gcbox " + e.kind}>
      <rect x={x} y={y} width={w} height={h} rx="5" />
      {big.map((l, i) => <text key={i} x={x + w / 2} y={y + h / 2 - tall / 2 + step * (i + 0.8)} fontSize={size} className="gcname">{l}</text>)}
      {e.teams && <text x={x + w / 2} y={y + h / 2 + tall / 2 - 2} fontSize="13" className="gcteams">{tr("{n} teams", { n: e.teams })}</text>}
    </g>
  );
  return href ? <a href={href}>{box}</a> : box;
}

export default function GcSeason({ title = "" }) {
  const tr = useT();
  const links = useFt("etapes27");
  const hrefOf = (id) => { const s = links && stepOf("g-" + id); return s ? stepHref(s) : ""; };
  const month = (i, style) => new Intl.DateTimeFormat(tr.lang, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2027, i, 15)));
  const name = (e) => (e.id === "gcc" ? tr("Game Changers Championship (GCC)") : (e.stage ? tr("Stage {n}", { n: e.stage }) + " · " : "") + tr(e.name));
  const count = (m) => (m.each ? tr("1 team from each region") : m.n === 1 ? tr("1 team") : tr("{n} teams", { n: m.n }));
  const move = (from, to) => GC_MOVES.find((m) => (from ? m.from === from : m.source) && m.to === to);
  return (
    <section className="gcseason">
      <h2>{title || tr("The 2027 season")}</h2>
      <div className="gcscroll" tabIndex={0} role={links ? undefined : "img"} aria-label={tr("The 2027 season")}>
        <svg viewBox="-62 -6 1796 692" className="gcsvg" aria-hidden={links ? undefined : true}>
          <defs>{["ko", "s1", "s2", "gcc"].map((c) => <marker key={c} id={"gcar-" + c} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 8 5 1 9" className={"gcline " + c} /></marker>)}</defs>
          {Array.from({ length: 13 }, (_, i) => <line key={i} x1={i * M} x2={i * M} y1="0" y2="680" className="gcgrid" />)}
          {LINES.map((y) => <line key={y} x1="0" x2={12 * M} y1={y} y2={y} className="gcgrid" />)}
          {GC_ROWS.map((r, i) => { const l = wrap(tr(r), 12), cy = (LINES[i] + LINES[i + 1]) / 2; return <g key={r} className={"gcrow" + (i === 4 ? " q" : "")}>{l.map((t, k) => <text key={k} transform={`translate(${-14 - (l.length - 1 - k) * 17} ${cy}) rotate(-90)`}>{t}</text>)}</g>; })}
          {Array.from({ length: 12 }, (_, i) => <text key={i} x={(i + 0.5) * M} y="666" className="gcmonth">{month(i, "short")}</text>)}
          {ARROWS.map((a, i) => <polyline key={i} points={a.p} className={"gcline " + a.c} markerEnd={a.plain ? undefined : `url(#gcar-${a.c})`} />)}
          {GC_EVENTS.map((e) => <Box key={e.id} e={e} tr={tr} href={hrefOf(e.id)} />)}
          {ARROWS.filter((a) => a.m).map((a, i) => { const m = move(...a.m); return (
            <g key={i}>
              {m.source && <text x={a.p.split(",")[0]} y="10" className="gcsource">{tr(m.source)}</text>}
              <text x={a.at[0]} y={a.at[1]} textAnchor={a.at[2] || "middle"} className={"gclabel " + a.c}>{a.cups ? tr("1 team each") : count(m)}</text>
            </g>
          ); })}
        </svg>
      </div>
      <ol className="gclist">{gcByMonth().map((m) => (
        <li key={m.month}>
          <b className="gcm">{month(m.month, "long")}</b>
          <ul>{m.events.map((e) => (
            <li key={e.id} className={"gcitem " + e.kind}>
              <b>{hrefOf(e.id) ? <a href={hrefOf(e.id)}>{name(e)}</a> : name(e)}</b>
              <small>{[e.until > m.month && tr("until {m}", { m: month(e.until, "long") }), e.teams && tr("{n} teams", { n: e.teams }), e.row === 4 && "VCT EMEA"].filter(Boolean).join(" · ")}</small>
              {e.in.map((x) => <span key={x.source}>← {count(x)} : {tr(x.source)}</span>)}
              {e.out.map((x) => <span key={x.to}>→ {count(x)} : {name(byId[x.to])}</span>)}
            </li>
          ))}</ul>
        </li>
      ))}</ol>
      <p className="hint">{tr("From the announced 2027 calendar. The months are a guide: the exact dates are still to come.")}</p>
    </section>
  );
}
