"use client";

// The editor's "Sources" screen: paste an event's Toornament, vlr.gg and Liquipedia links, the site reads them at once and says what it found.
import { useState } from "react";
import { useT } from "./lang.jsx";
import { EVENT_NAMES } from "../lib/paths.js";

const when = (iso, lang) => (iso ? new Date(iso).toLocaleString(lang === "fr" ? "fr-FR" : undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

function Row({ r, call, onDone }) {
  const tr = useT();
  const s = r.set || {};
  const [v, setV] = useState({ toornament: s.toornament || "", vlr: s.vlr || "", stage: s.stage || "", bracket: !!s.bracket, lp: s.lp || "" });
  const [busy, setBusy] = useState(false);
  const [read, setRead] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  // keep: a stage picked in what was found; the list stays shown meanwhile (the unsaved-changes guard finds its form by the button pressed)
  const send = async (next, keep = false) => {
    setBusy(true);
    if (!keep) setRead(null);
    try {
      const j = await call("/api/sources", { event: r.event, ...next });
      setRead(j.read || {});
      onDone(tr("Saved and read: see what was found under the event."));
    } catch (err) { onDone(tr.server(err.message)); }
    setBusy(false);
  };
  const save = (e) => { e.preventDefault(); send(v); };
  const pickStage = (stage) => { if (busy) return; const next = { ...v, stage }; setV(next); send(next, true); };
  const field = (label, k, placeholder, extra = {}) => (
    <label className="srcf">{label}<input value={v[k]} onChange={set(k)} placeholder={placeholder} {...extra} /></label>
  );
  return (
    <form className="srcrow" onSubmit={save}>
      <b className="srcname">{tr(EVENT_NAMES[r.event] || r.event)}</b>
      <div className="srcnow">
        {r.toornament ? <span><a href={r.toornament.link} target="_blank" rel="noopener noreferrer">Toornament</a> <small>{r.toornament.error ? `⚠️ ${r.toornament.error}` : r.toornament.at ? `${tr("read")} ${when(r.toornament.at, tr.lang)}` : tr("not read yet")}</small></span>
          : r.qualifier ? <span className="muted">{tr("No Toornament")}</span> : null}
        {r.vlr ? <span><a href={r.vlr.link} target="_blank" rel="noopener noreferrer">vlr.gg{r.vlr.stage ? ` · ${r.vlr.stage}` : ""}</a> <small>{r.vlr.at ? `${r.vlr.matches} ${tr("matches")} · ${when(r.vlr.at, tr.lang)}` : tr("not read yet")}</small></span>
          : <span className="muted">{tr("No vlr.gg")}</span>}
        {r.bracket && <small>📊 {tr("bracket from vlr.gg")}</small>}
        {r.lp ? <span><a href={r.lp.link} target="_blank" rel="noopener noreferrer">Liquipedia</a> <small>{r.lp.reference ? tr("link to open") : r.lp.error ? `⚠️ ${r.lp.error}` : r.lp.at ? `${r.lp.matches} ${tr("matches")} · ${when(r.lp.at, tr.lang)}` : tr("not read yet")}</small></span>
          : <span className="muted">{tr("No Liquipedia")}</span>}
      </div>
      <div className="srcfields">
        {r.qualifier ? field("Toornament", "toornament", tr("Link (or off)")) : <span className="srcf srcnone">Toornament<em>{tr("Not for this event")}</em></span>}
        {field("vlr.gg", "vlr", tr("Link (or off)"))}
        {field(tr("vlr.gg stage"), "stage", tr("e.g. Qualifier #2"))}
        {field("Liquipedia", "lp", tr("Link (or off)"))}
      </div>
      <div className="srcact">
        {r.qualifier && <label className="srcbr"><input type="checkbox" checked={v.bracket} onChange={set("bracket")} /> {tr("Bracket from vlr.gg")}</label>}
        <button type="submit" className="btn pri small" disabled={busy}>{busy ? tr("Reading…") : tr("Save")}</button>
      </div>
      {busy && <p className="srcread muted">🔎 {tr("Reading the links…")}</p>}
      {read && <ReadReport read={read} stage={v.stage} onStage={pickStage} busy={busy} />}
    </form>
  );
}

/** What the reads right after saving found: one line per source, and vlr.gg's stages to pick this event's. */
function ReadReport({ read, stage, onStage, busy }) {
  const tr = useT();
  const { vlr, toornament, lp } = read;
  const bad = (x) => <span className="srcko">⚠️ {tr(x.error)}</span>;
  if (!vlr && !toornament && !lp) return <p className="srcread muted">{tr("No link to read for this event.")}</p>;
  return (
    <div className="srcread">
      {vlr && (vlr.error ? <p>vlr.gg : {bad(vlr)}</p> : (
        <p>vlr.gg : <b className={vlr.matches ? "srcok" : "srcko"}>{vlr.matches ? "✅" : "⚠️"} {tr("{n} matches for this event", { n: vlr.matches })}</b> <small className="muted">{tr("({done} finished, {total} on the vlr.gg page)", { done: vlr.done, total: vlr.total })}</small>{vlr.placed ? <b className="srcok"> · {tr("{n} things put on the site", { n: vlr.placed })}</b> : <small className="muted"> · {tr("nothing new for the site")}</small>}</p>
      ))}
      {vlr && !vlr.error && vlr.stages && vlr.stages.length > 0 && (
        <div className="srcstages">
          <small className="muted">{vlr.matches ? tr("Stages on vlr.gg:") : tr("No match fits the stage: pick this event's on vlr.gg:")}</small>
          {vlr.stages.map((s) => (
            <button key={s.stage} type="button" className={`srcstage${stage && s.stage.toLowerCase().includes(stage.toLowerCase()) ? " on" : ""}`} aria-busy={busy} onClick={() => onStage(s.stage)}>{s.stage} <em>{s.matches}</em></button>
          ))}
        </div>
      )}
      {toornament && (toornament.error ? <p>Toornament : {bad(toornament)}</p> : <p>Toornament : <b className="srcok">✅ {tr("read, {teams} teams", { teams: toornament.teams })}</b>{toornament.changed ? <small className="muted"> · {tr("{n} changes", { n: toornament.changed })}</small> : null}</p>)}
      {lp && (lp.error ? <p>Liquipedia : {bad(lp)}</p> : lp.found ? <p>Liquipedia : <b className="srcok">✅ {tr("page found")}</b></p> : <p>Liquipedia : <b className={lp.matches ? "srcok" : "srcko"}>{lp.matches ? "✅" : "⚠️"} {tr("{n} matches", { n: lp.matches })}</b>{lp.changes ? <small className="muted"> · {tr("{n} changes", { n: lp.changes })}</small> : null}</p>)}
    </div>
  );
}

export function SourcesEditor({ list, call, onDone }) {
  const tr = useT();
  return (
    <details className="einfo srcbox">
      <summary><b>🔗 {tr("Sources: Toornament, vlr.gg and Liquipedia")}</b></summary>
      <div className="srcbody">
        <p className="hint">{tr("Paste a tournament's Toornament page or an event's vlr.gg page: the site follows it from the next round, without changing the code. Empty: back to the default. \"off\": stop following. On vlr.gg, one event often holds several qualifiers: write the words of the stage that are this one's (e.g. \"Qualifier #2\").")}</p>
        <p className="hint">{tr("Liquipedia: the EU Qualifier Playoffs' Swiss pairings, semifinals, scores and times are read there as a second source and fill what is still empty (nothing an editor typed is changed). For the other events, the Liquipedia page is kept as a link to open.")}</p>
        <div className="srclist">{list.map((r) => <Row key={r.event} r={r} call={call} onDone={onDone} />)}</div>
      </div>
    </details>
  );
}
