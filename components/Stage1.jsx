"use client";

// VCT EMEA Stage 1: Europe Open (lib/stage1.js): the diagram on a computer, step by step on a phone.
// Shows only with html[data-ft~="stage1"] (lib/apercu.js).
import { useT } from "./lang.jsx";
import { useFt } from "./Maj40Bits.jsx";
import { stepHref, stepOf } from "../lib/season27.js";
import { S1_MOVES, S1_STEPS, s1Count } from "../lib/stage1.js";

// The lines, drawn by hand so that they go round the boxes, then each number's place.
const ARROWS = ["301,185 448,185 448,73 599,73", "150,253 150,290 381,290 381,323", "194,368 242,368 242,440", "194,440 290,440", "194,517 242,517 242,440",
  "889,73 1213,73 1213,323", "471,441 522,441 522,229 1213,229 1213,323", "935,229 935,323", "749,365 798,365 798,441", "749,441 845,441", "749,515 798,515 798,441",
  "910,619 937,619 937,557", "910,668 937,668 937,557", "1027,440 1124,440", "1306,441 1370,441 1370,182 1427,182"];
const HEADS = [0, 1, 3, 5, 7, 9, 11, 13, 14]; // the lines that end with an arrow
const NUMBERS = [["kick", "masters", 448, 126], ["kick", "pi", 267, 290], ["q1", "pi", 242, 388], ["q2", "pi", 242, 440], ["q3", "pi", 242, 495], ["masters", "p2", 1213, 163],
  ["pi", "p2", 1073, 229], ["pi", "p1", 935, 274], ["q4", "p1", 798, 386], ["q5", "p1", 798, 441], ["q6", "p1", 798, 494], ["Wildcard", "p1", 937, 586], ["Game Changers", "p1", 937, 642],
  ["p1", "p2", 1073, 440], ["p2", "cup", 1370, 310]];

const cut = ({ x, y, w, h }, c = 12) => `${x + c},${y} ${x + w - c},${y} ${x + w},${y + c} ${x + w},${y + h - c} ${x + w - c},${y + h} ${x + c},${y + h} ${x},${y + h - c} ${x},${y + c}`;

function Step({ s, tr, href }) {
  const words = tr(s.name).split(" ");
  const lines = s.kind === "qual" || s.id === "cup" ? [tr(s.name)] : [words.slice(0, -1).join(" "), words[words.length - 1]];
  const size = Math.min(22, (s.w - 16) / (Math.max(...lines.map((l) => l.length)) * 0.66)), notes = s.notes || [];
  const tall = lines.length * size * 1.1 + (notes.length ? 8 + notes.length * 20 : 0), top = s.y + s.h / 2 - tall / 2;
  const box = (
    <g className={"s1box " + s.kind}>
      <polygon points={cut(s)} />
      {lines.map((l, i) => <text key={i} x={s.x + s.w / 2} y={top + size * 1.1 * (i + 0.8)} fontSize={size} className="gcname">{l}</text>)}
      {notes.map((l, i) => <text key={l} x={s.x + s.w / 2} y={top + lines.length * size * 1.1 + 22 + i * 20} fontSize="15" className="gcteams">{tr(l)}</text>)}
    </g>
  );
  return href ? <a href={href}>{box}</a> : box;
}

export default function Stage1() {
  const tr = useT();
  const links = useFt("etapes27");
  const hrefOf = (id) => (!links ? "" : id === "kick" ? "/vctemea/kickoff/overview" : stepHref(stepOf("e-" + id)));
  const name = (id) => { const s = S1_STEPS.find((x) => x.id === id); return tr(s.name) + (id === "p1" || id === "p2" ? " · " + tr(s.notes[0]) : ""); };
  const count = (n) => (n[0] === 1 && n[1] === 1 ? tr("1 team") : tr("{n} teams", { n: s1Count(n) }));
  return (
    <section className="gcseason stage1">
      <h2>VCT EMEA Stage 1: Europe Open</h2>
      <div className="gcscroll" tabIndex={0} role={links ? undefined : "img"} aria-label="VCT EMEA Stage 1: Europe Open">
        <svg viewBox="0 0 1725 692" className="gcsvg" aria-hidden={links ? undefined : true}>
          <defs><marker id="s1ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 8 5 1 9" className="s1line" /></marker></defs>
          {ARROWS.map((p, i) => <polyline key={i} points={p} className="s1line" markerEnd={HEADS.includes(i) ? "url(#s1ar)" : undefined} />)}
          {S1_STEPS.map((s) => <Step key={s.id} s={s} tr={tr} href={hrefOf(s.id)} />)}
          <text x="900" y="624" className="s1from">{tr("Wildcard")}</text>
          <text x="900" y="673" className="s1from">Game Changers</text>
          {NUMBERS.map(([from, to, x, y]) => { const n = s1Count(S1_MOVES.find((m) => (m.from || m.source) === from && m.to === to).n), w = n.length > 1 ? 58 : 40; return (
            <g key={from + to} className="s1num"><polygon points={`${x - w / 2 + 9},${y - 12} ${x + w / 2 - 9},${y - 12} ${x + w / 2},${y} ${x + w / 2 - 9},${y + 12} ${x - w / 2 + 9},${y + 12} ${x - w / 2},${y}`} /><text x={x} y={y + 5.5}>{n}</text></g>
          ); })}
        </svg>
      </div>
      <ol className="gclist"><li><ul>{S1_STEPS.map((s) => (
        <li key={s.id} className={"gcitem s1-" + s.kind}>
          <b>{hrefOf(s.id) ? <a href={hrefOf(s.id)}>{name(s.id)}</a> : name(s.id)}</b>
          {s.notes && <small>{s.notes.filter((n) => !/^Phase/.test(n)).map((n) => tr(n)).join(" · ")}</small>}
          {S1_MOVES.filter((m) => m.to === s.id && m.source).map((m) => <span key={m.source}>← {count(m.n)} : {tr(m.source)}</span>)}
          {S1_MOVES.filter((m) => m.from === s.id).map((m) => <span key={m.to}>→ {count(m.n)} : {name(m.to)}</span>)}
        </li>
      ))}</ul></li></ol>
      <p className="hint">{tr("The numbers are the teams that go on to the next step. A range depends on the results of the teams before it.")}</p>
    </section>
  );
}
