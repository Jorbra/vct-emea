"use client";

// The editor's reading indicator: while the site reads Liquipedia or vlr.gg, a pill says so (and which page); once it is over,
// a short notice says it ended. Reads come in bursts (vlr.gg's pages 10 s apart): a burst counts as one read until 12 s pass
// with nothing new. Asks the server every 3 s while the tab is shown.
import { useEffect, useRef, useState } from "react";
import { useT } from "./lang.jsx";
import { labelOf, phaseOf } from "../lib/readingphase.js";
import { EVENT_NAMES } from "../lib/paths.js";

const NAMES = { lp: "Liquipedia", vlr: "vlr.gg" };
const EVERY = 3000;
const NOTICE = 6000;

const ago = (ms, tr) => (ms < 60000 ? tr("{n} s ago", { n: Math.max(1, Math.round(ms / 1000)) }) : ms < 3600000 ? tr("{n} min ago", { n: Math.round(ms / 60000) }) : tr("{n} h ago", { n: Math.round(ms / 3600000) }));

export default function ReadingBadge() {
  const tr = useT();
  // what a read is, in words: "MENA Qualifier Playoffs", "EU Qualifier 1: Team A – Team B", "team Team A"...
  const say = (w) => { const l = labelOf(w, (e) => tr(EVENT_NAMES[e] || e)); return l ? tr(l[0], l[1]) : ""; };
  const [data, setData] = useState(null);
  const [notices, setNotices] = useState([]);
  const last = useRef({});
  const skew = useRef(0);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const ask = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch("/api/reading", { cache: "no-store" });
          if (res.ok) {
            const j = await res.json();
            if (!alive) return;
            skew.current = j.now - Date.now();
            for (const s of Object.keys(NAMES)) {
              const p = phaseOf(j[s], j.now);
              // a read seen going on is over: say so for a few seconds
              if (last.current[s] === "reading" && p === "done") {
                const n = { id: `${s}-${j.now}`, s, ok: !j[s] || j[s].ok !== false, what: j[s] && j[s].what };
                setNotices((x) => [...x, n]);
                setTimeout(() => setNotices((x) => x.filter((y) => y.id !== n.id)), NOTICE);
              }
              last.current[s] = p;
            }
            setData(j);
          }
        } catch { /* tried again in a moment */ }
      }
      if (alive) timer = setTimeout(ask, EVERY);
    };
    ask();
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  if (!data) return null;
  const now = Date.now() + skew.current;
  return (
    <div className="lecbar" aria-live="polite">
      {Object.entries(NAMES).map(([s, name]) => {
        const r = data[s];
        const p = phaseOf(r, now);
        if (p === "idle") return <span key={s} className="lecpill idle">{name} · {tr("not read yet")}</span>;
        if (p === "reading") return (
          <span key={s} className="lecpill on" title={say(r.what)}>
            <i className="lecdot" /> {tr("Reading {site}…", { site: name })}{say(r.what) ? <b> {say(r.what)}</b> : null}
          </span>
        );
        return (
          <span key={s} className={`lecpill${r.ok === false ? " bad" : ""}`} title={r.error || ""}>
            {r.ok === false ? "⚠️" : "✓"} {tr("{site}: last read {when}", { site: name, when: ago(now - Date.parse(r.end || r.at), tr) })}{say(r.what) ? <small> · {say(r.what)}</small> : null}
          </span>
        );
      })}
      {notices.map((n) => (
        <span key={n.id} className={`lecdone${n.ok ? "" : " bad"}`}>{n.ok ? "✅" : "⚠️"} {tr(n.ok ? "Reading {site} finished" : "Reading {site} ended with an error", { site: NAMES[n.s] })}{say(n.what) ? ` · ${say(n.what)}` : ""}</span>
      ))}
    </div>
  );
}
