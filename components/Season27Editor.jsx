"use client";

// The editor's "2027 season" screen: for each step, its Liquipedia and vlr.gg links, its dates, its teams, its matches and its final
// places. Everything here completes or replaces what the site finds by itself; an empty field leaves it to the site.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LangProvider, useT } from "./lang.jsx";
import { CIRCUITS, STEPS, stepHref, stepName, stepOf } from "../lib/season27.js";
import { stepWhen } from "./Season27.jsx";

const link = (p) => `https://liquipedia.net/valorant/${p}`;
const local = (iso) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const typed = (s) => ({
  lp: (s.lp || []).map(link).join("\n"), vlr: s.vlr ? `https://www.vlr.gg/event/${s.vlr}` : "", stage: s.stage || "", start: s.start || "", end: s.end || "",
  add: (s.add || []).join("\n"), out: (s.out || []).join("\n"), order: (s.order || []).join("\n"),
  matches: (s.matches || []).map((m) => ({ ...m, at: local(m.at), sa: m.sa ?? "", sb: m.sb ?? "" })),
});

function StepForm({ r, data }) {
  const tr = useT();
  const router = useRouter();
  const step = stepOf(r.id);
  const [v, setV] = useState(() => typed(r.saved));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const setM = (i, k, value) => setV((x) => ({ ...x, matches: x.matches.map((m, j) => (j === i ? { ...m, [k]: value } : m)) }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setNote(null);
    try {
      const body = { id: r.id, ...v, matches: v.matches.map((m) => ({ ...m, at: m.at ? new Date(m.at).toISOString() : "" })) };
      const res = await fetch("/api/season27", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Error");
      setNote({ ok: true, text: tr("Saved.") });
      router.refresh();
    } catch (err) { setNote({ ok: false, text: tr.server(err.message) }); }
    setBusy(false);
  };
  const known = [...new Set([...r.teams.map((t) => t.name), ...v.add.split("\n").map((x) => x.trim()).filter(Boolean)])];
  const listId = "s27-teams-" + r.id;
  return (
    <form className="s27form" onSubmit={save}>
      <div className="s27now">
        {step.old && <p>{tr("On the site, this step opens the page that was already there: {name}.", { name: step.old[1] })}</p>}
        {r.pages.length ? r.pages.map((p) => { const x = data.read[p]; return <p key={p}>📄 <a href={link(p)} target="_blank" rel="noopener noreferrer">{p.replace(/_/g, " ")}</a> <small>{r.auto ? tr("found by itself") + " · " : ""}{!x ? tr("not read yet") : !x.ok ? "⚠️ " + tr("no such page") : `${x.matches} ${tr("Matches").toLowerCase()}`}</small></p>; }) : <p className="muted">{tr("No Liquipedia page yet: the site looks for it every 6 hours.")}</p>}
        <p>{tr("Teams")} : <b>{r.teams.length ? r.teams.map((t) => t.name).join(", ") : "–"}</b></p>
        {r.ranking.length > 0 && <p>{tr("Final places")} : <b>{r.ranking.join(", ")}</b></p>}
      </div>
      <div className="s27fields">
        <label>{tr("First day")}<input type="date" value={v.start} onChange={set("start")} /></label>
        <label>{tr("Last day")}<input type="date" value={v.end} onChange={set("end")} /></label>
        <label className="wide">{tr("Liquipedia pages (one per line)")}<textarea rows="2" value={v.lp} onChange={set("lp")} placeholder="https://liquipedia.net/valorant/…" /></label>
        <label>{tr("vlr.gg link")}<input value={v.vlr} onChange={set("vlr")} placeholder="https://www.vlr.gg/event/…" /></label>
        <label>{tr("Only the matches whose round says")}<input value={v.stage} onChange={set("stage")} placeholder={tr("e.g. Phase 1")} /></label>
        <label>{tr("Teams to add (one per line)")}<textarea rows="3" value={v.add} onChange={set("add")} /></label>
        <label>{tr("Teams to take out (one per line)")}<textarea rows="3" value={v.out} onChange={set("out")} /></label>
        <label>{step.regions ? tr("Winners, one per region (one per line)") : tr("Final places, from first to last (one per line)")}<textarea rows="3" value={v.order} onChange={set("order")} /></label>
      </div>
      <p className="hint">{tr("The final places send the teams on to the next steps by themselves.")}</p>
      <details className="s27ms" open={v.matches.length > 0}>
        <summary>{tr("Matches typed by hand")} ({v.matches.length})</summary>
        <datalist id={listId}>{known.map((n) => <option key={n} value={n} />)}</datalist>
        {v.matches.map((m, i) => (
          <div key={i} className="s27m">
            <input aria-label={tr("Round")} placeholder={tr("Round")} value={m.round || ""} onChange={(e) => setM(i, "round", e.target.value)} />
            <input aria-label={tr("Date and time")} type="datetime-local" value={m.at} onChange={(e) => setM(i, "at", e.target.value)} />
            <input aria-label={tr("First team")} placeholder={tr("First team")} list={listId} value={m.a} onChange={(e) => setM(i, "a", e.target.value)} />
            <input aria-label={tr("First team's score")} className="sc" inputMode="numeric" value={m.sa} onChange={(e) => setM(i, "sa", e.target.value)} />
            <input aria-label={tr("Second team's score")} className="sc" inputMode="numeric" value={m.sb} onChange={(e) => setM(i, "sb", e.target.value)} />
            <input aria-label={tr("Second team")} placeholder={tr("Second team")} list={listId} value={m.b} onChange={(e) => setM(i, "b", e.target.value)} />
            <select aria-label="Bo" value={m.bo || 3} onChange={(e) => setM(i, "bo", Number(e.target.value))}>{[1, 3, 5].map((n) => <option key={n} value={n}>Bo{n}</option>)}</select>
            <button type="button" className="btn small" aria-label={tr("Remove this match")} onClick={() => setV((x) => ({ ...x, matches: x.matches.filter((_, j) => j !== i) }))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn small" onClick={() => setV((x) => ({ ...x, matches: [...x.matches, { round: "", at: "", a: "", b: "", sa: "", sb: "", bo: 3 }] }))}>+ {tr("Add a match")}</button>
      </details>
      <div className="s27act"><button type="submit" className="btn pri" disabled={busy}>{busy ? "…" : tr("Save")}</button> <a className="btn" href={stepHref(step)}>{tr("See the page")}</a>{note && <span role="status" className={note.ok ? "s27ok" : "s27err"}>{note.text}</span>}</div>
    </form>
  );
}

function View({ data }) {
  const tr = useT();
  const [open, setOpen] = useState("");
  const [copied, setCopied] = useState("");
  const of = Object.fromEntries(data.steps.map((r) => [r.id, r]));
  return (
    <div className="wrap s27ed">
      <p className="guidelink"><a className="btn" href="/admin">← {tr("Editor")}</a> <a className="btn" href="/saison/2027">{tr("See the page")}</a></p>
      <h1>{tr("The 2027 season")}</h1>
      <p className="note">{tr("The site looks by itself for each step's Liquipedia page, reads its teams and results, and sends the qualified teams on. Fill in only what is missing or wrong.")}</p>
      {data.looked.at && <p className="hint">{data.looked.error ? `⚠️ ${data.looked.error}` : tr("{n} pages of the season found on Liquipedia.", { n: data.looked.n })}</p>}
      {data.others.length > 0 && (
        <details className="s27others"><summary>{tr("Pages found that belong to no step ({n})", { n: data.others.length })}</summary>
          <p className="hint">{tr("Copy a link, then paste it in the step it belongs to.")}</p>
          <ul>{data.others.map((p) => <li key={p}><a href={link(p)} target="_blank" rel="noopener noreferrer">{p.replace(/_/g, " ")}</a> <button type="button" className="btn small" onClick={() => { navigator.clipboard.writeText(link(p)).then(() => setCopied(p), () => {}); }}>{copied === p ? tr("Copied") : tr("Copy")}</button></li>)}</ul>
        </details>
      )}
      {Object.entries(CIRCUITS).map(([c, title]) => (
        <section key={c}>
          <h2>{title}</h2>
          {STEPS.filter((s) => s.circuit === c).map((s) => { const r = of[s.id]; const on = open === s.id; return (
            <div key={s.id} className={"s27row" + (on ? " on" : "")}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : s.id)}>
                <b>{stepName(s, tr)}</b><span>{stepWhen({ ...s, start: r.start, end: r.end }, tr)}</span>
                <small>{r.teams.length}{s.size ? `/${s.size}` : ""} {tr("teams")} · {r.matches} {tr("Matches").toLowerCase()} · {r.pages.length ? "Liquipedia ✓" : tr("No Liquipedia")}</small>
              </button>
              {on && <StepForm r={r} data={data} />}
            </div>
          ); })}
        </section>
      ))}
    </div>
  );
}
export default function Season27Editor({ data, lang }) {
  return <LangProvider lang={lang}><View data={data} /></LangProvider>;
}
