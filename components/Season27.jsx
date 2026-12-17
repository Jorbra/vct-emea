"use client";

// The steps of the 2027 season (lib/season27.js): a step's page, the page that lists them all, and their place on the calendar and
// on the home page. Preview "etapes27" (lib/apercu.js): the server sends nothing of it to the others.
import { useState } from "react";
import { LangProvider, LangSwitch, useT } from "./lang.jsx";
import SiteNav from "./SiteNav.jsx";
import { ThemeSwitch } from "./theme.jsx";
import { EmeaMark } from "./Brand.jsx";
import SearchBar from "./SearchBar.jsx";
import { PartTabs } from "./Round10.jsx";
import { useAutoRefresh } from "./autoRefresh.js";
import { Broadcast, Matches, Standings, Stats, Team, Teams } from "./LpTournamentPage.jsx";
import GcSeason from "./GcSeason.jsx";
import Stage1 from "./Stage1.jsx";
import { localeOf } from "../lib/i18n.js";
import { formatLine } from "../lib/lpwords.js";
import { formatDates } from "../lib/status.js";
import { CIRCUITS, STEPS, inMonth, kickoffInMonth, nextSteps, stepHref, stepName, stepOf } from "../lib/season27.js";

const STATE = { over: ["done", "Finished"], on: ["live", "Live"], next: ["open", "Upcoming"] };

/** A step's dates: those announced, else its months, else "to be announced". */
export function stepWhen(s, tr) {
  const locale = localeOf(tr.lang);
  const day = (d, year) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  if (s.start) return s.end && s.end !== s.start ? `${day(s.start, s.start.slice(0, 4) !== s.end.slice(0, 4))} – ${day(s.end, true)}` : day(s.start, true);
  if (!s.month) return tr("Dates to be announced");
  const month = (m, y) => new Intl.DateTimeFormat(locale, { month: "long", ...(y ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(Date.UTC(2027, m, 15)));
  const [a, b] = s.month;
  return tr("Planned: {when}", { when: a === b ? month(a, true) : `${month(a)} – ${month(b, true)}` });
}

const State = ({ s }) => { const tr = useT(); const [c, w] = STATE[s.status]; return <span className={"evstate " + c}>{tr(w)}</span>; };

export function StepCard({ s, circuit = false }) {
  const tr = useT();
  return (
    <a className={"evcard s27card " + STATE[s.status][0] + (s.circuit === "gc" ? " rg-gc" : " rg-emea")} href={stepHref(s)}>
      <span className="evtop"><State s={s} /><span className="evcount">{s.size ? `${Math.min(s.count, s.size)}/${s.size} ${tr("teams")}` : s.count ? `${s.count} ${tr("teams")}` : ""}</span></span>
      <span className="evtitle">{stepName(s, tr)}</span>
      <span className="evdates">{stepWhen(s, tr)}</span>
      {circuit && <span className="evmeta">{CIRCUITS[s.circuit]}</span>}
    </a>
  );
}

const KICKOFF = "/vctemea/kickoff/overview";
/** The EMEA Kickoff, where the season starts, with its own dates. */
function KickoffCard({ k }) {
  const tr = useT();
  const [c, w] = k.state === "done" ? STATE.over : k.state === "live" ? STATE.on : STATE.next;
  return (
    <a className={"evcard s27card rg-emea " + c} href={KICKOFF}>
      <span className="evtop"><span className={"evstate " + c}>{tr(w)}</span><span className="evcount">{k.count}/12 {tr("teams")}</span></span>
      <span className="evtitle">EMEA Kickoff</span>
      <span className="evdates">{formatDates(k, tr.lang) || tr("Dates to be announced")}</span>
    </a>
  );
}

function Top({ title, crumbs }) {
  const tr = useT();
  return (
    <>
      <div className="topbar">
        <h1 className="brandh"><a className="homelink" href="/" title={tr("Home")}><EmeaMark /></a><span>{title}</span></h1>
        <SearchBar />
        <div className="prefs"><ThemeSwitch /><LangSwitch /></div>
      </div>
      <SiteNav />
      <nav className="crumbs" aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> › {crumbs}</nav>
    </>
  );
}

const fromName = (w, tr) => (w.source ? tr(w.source) : w.from === "kickoff" ? "EMEA Kickoff" : w.from === "lp" || w.from === "hand" ? "" : stepName(stepOf(w.from), tr));
const fromHref = (w) => (w.source || w.from === "lp" || w.from === "hand" ? "" : w.from === "kickoff" ? "/vctemea/kickoff/overview" : stepHref(stepOf(w.from)));
const countText = (n, tr) => (n[1] === 1 ? tr("1 team") : tr("{n} teams", { n: n[0] === n[1] ? n[0] : `${n[0]}-${n[1]}` }));

/** The teams of the step, each with where it comes from, then the places still open. */
function Places({ x, logos }) {
  const tr = useT();
  // an open place is said by where its team will come from; a hand-added team may be one of those: nothing is said once the step is full
  const full = x.size > 0 && x.teams.length >= x.size;
  const open = full ? [] : x.wait.filter((w) => !w.got);
  return (
    <section>
      <h2>{tr("Teams")} <small className="s27n">{x.size ? `${x.teams.length}/${x.size}` : x.teams.length || ""}</small></h2>
      {x.teams.length > 0 && (
        <div className="s27teams">{x.teams.map((t) => (
          <div key={t.name} className="s27team"><Team name={t.name} teams={logos} />{fromName(t, tr) && <small>{fromName(t, tr)}</small>}</div>
        ))}</div>
      )}
      {open.length > 0 && (
        <ul className="s27wait">{open.map((w, i) => (
          <li key={i}><b>{w.n ? countText(w.n, tr) : tr("1 team from each region")}</b> <span>{fromHref(w) ? <a href={fromHref(w)}>{fromName(w, tr)}</a> : fromName(w, tr)}</span></li>
        ))}</ul>
      )}
      {!x.teams.length && !open.length && <p className="note">{tr("The teams are still to come.")}</p>}
    </section>
  );
}

/** The final places, and for each where the team goes next. */
function Ranking({ x, next, logos }) {
  const tr = useT();
  const rows = x.ranking.length ? x.ranking : x.winners.map((name) => ({ name, lo: 1, hi: 1 }));
  const goes = (r) => next.filter((m) => Array.isArray(m.take) ? r.lo >= m.take[0] && r.hi <= m.take[1] : m.take === "each" ? r.lo === 1 : false).map((m) => stepOf(m.to));
  if (!rows.length) return null;
  return (
    <section>
      <h2>{tr("Results")}</h2>
      <div className="tablewrap"><table className="s27rank">
        <thead><tr><th>{tr("Place")}</th><th>{tr("Team")}</th><th>{tr("Goes on to")}</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.name}><td className="nowrap"><b>{r.lo === r.hi ? r.lo : `${r.lo}-${r.hi}`}</b></td><td><Team name={r.name} teams={logos} /></td>
            <td>{goes(r).map((s) => <a key={s.id} href={stepHref(s)}>{stepName(s, tr)}</a>)}</td></tr>
        ))}</tbody>
      </table></div>
    </section>
  );
}

/** Where this step leads. */
function Next({ next }) {
  const tr = useT();
  if (!next.length) return null;
  return (
    <section>
      <h2>{tr("Where it leads")}</h2>
      <ul className="s27next">{next.map((m) => { const s = stepOf(m.to); return <li key={m.to}><b>{m.n ? countText(m.n, tr) : tr("1 team from each region")}</b> → <a href={stepHref(s)}>{stepName(s, tr)}</a></li>; })}</ul>
    </section>
  );
}

const isBracket = (stage) => /\b(upper|lower|mid|bracket|quarter|semi|final|round of)/i.test(stage || "") && !/group|swiss/i.test(stage || "");
const sideOf = (stage) => (/\blower\b/i.test(stage) ? "Lower Bracket" : /\bmid\b/i.test(stage) ? "Mid Bracket" : /\bupper\b/i.test(stage) ? "Upper Bracket" : "");
/** The bracket, one column a round, its upper part above its lower part; the rounds as Liquipedia names them. */
function Bracket({ matches, logos }) {
  const tr = useT();
  const rounds = new Map();
  for (const m of matches.filter((y) => isBracket(y.stage))) rounds.set(m.stage, [...(rounds.get(m.stage) || []), m]);
  if (rounds.size < 2) return null;
  const parts = new Map();
  for (const [name, list] of rounds) { const k = sideOf(name); parts.set(k, [...(parts.get(k) || []), [name, list]]); }
  // a page lists a bracket branch by branch: fewer matches, later round
  const order = (a, b) => b[1].length - a[1].length || String(a[1][0].at || "~").localeCompare(String(b[1][0].at || "~"));
  return (
    <div className="s27brackets">{[...parts].map(([side, list]) => (
      <section key={side}>
        {side && <h2>{tr(side)}</h2>}
        <div className="s27cols" tabIndex={0}>{list.sort(order).map(([name, ms]) => (
          <div key={name} className="s27col"><h3>{tr(name)}</h3>
            {ms.map((m) => { const w = m.done && m.sa !== m.sb ? (m.sa > m.sb ? "a" : "b") : ""; return (
              <div key={m.id} className={"s27bm" + (m.live ? " live" : "")}>
                {["a", "b"].map((k) => <div key={k} className={w ? (w === k ? "w" : "lo") : ""}><Team name={m[k]} teams={logos} /><b>{m["s" + k] ?? ""}</b></div>)}
              </div>
            ); })}
          </div>
        ))}</div>
      </section>
    ))}</div>
  );
}

function StepView({ data, lang }) {
  const tr = useT();
  useAutoRefresh();
  const { step: x, lp, next } = data;
  const name = stepName(x, tr);
  const bracket = new Set(lp.matches.filter((m) => isBracket(m.stage)).map((m) => m.stage)).size > 1;
  const tabs = [
    ["overview", tr("Overview")],
    lp.matches.length > 0 && ["matches", tr("Matches")],
    bracket && ["bracket", tr("Bracket")],
    lp.standings.length > 0 && ["groups", tr("Standings")],
    lp.participants.some((p) => p.rosters.length) && ["teams", tr("Rosters")],
    (lp.stats.length > 0 || lp.counted.players.length > 0 || lp.counted.maps.length > 0) && ["stats", tr("Stats")],
    lp.talent.length > 0 && ["broadcast", tr("Broadcast")],
  ].filter(Boolean);
  const [tab, setTab] = useState("overview");
  const part = tabs.some((t) => t[0] === tab) ? tab : "overview";
  const same = STEPS.filter((s) => s.circuit === x.circuit);
  return (
    <div className="wrap teampage lttour s27">
      <Top title={name} crumbs={<><a href="/saison/2027">{tr("The 2027 season")}</a> › <span>{CIRCUITS[x.circuit]}</span> › <span>{name}</span></>} />
      <nav className="s27steps" aria-label={CIRCUITS[x.circuit]}>{x.circuit === "emea" && <a href={KICKOFF}>EMEA Kickoff</a>}{same.map((s) => <a key={s.id} href={stepHref(s)} aria-current={s.id === x.id ? "page" : undefined}>{stepName(s, tr)}</a>)}</nav>
      <div className="thead"><div>
        <div className="tname">{CIRCUITS[x.circuit]} · {name}</div>
        <div className="tsub"><State s={x} /> {stepWhen(x, tr)}{x.size ? ` · ${tr("{n} teams", { n: x.size })}` : ""}</div>
      </div></div>
      {data.pending && <p className="note lpwait" role="status">{tr("Looking for this information…")}</p>}
      {lp.matches.some((m) => m.live) && <span className="lv" hidden />}
      {tabs.length > 1 && <PartTabs value={part} onChange={setTab} label={name} items={tabs} />}
      {part === "overview" && (
        <>
          <Ranking x={x} next={next} logos={lp.logos} />
          <Places x={x} logos={lp.logos} />
          {lp.format.length > 0 && <section><h2>{tr("Format")}</h2><ul className="ltformat">{lp.format.map((l, i) => <li key={i} style={{ "--d": l.depth }} className={l.depth ? "" : "top"}>{formatLine(l.text, tr, tr.lang, localeOf(tr.lang))}</li>)}</ul></section>}
          <Next next={next} />
          {!lp.matches.length && <p className="note">{tr("The matches will show here as soon as they are announced.")}</p>}
        </>
      )}
      {part === "matches" && <Matches lp={lp} lang={lang} />}
      {part === "bracket" && <Bracket matches={lp.matches} logos={lp.logos} />}
      {part === "groups" && <Standings lp={lp} />}
      {part === "teams" && <Teams lp={lp} />}
      {part === "stats" && <Stats lp={lp} />}
      {part === "broadcast" && <Broadcast lp={lp} />}
      {(lp.sources.length > 0 || data.vlr) && (
        <p className="note">{tr("Tournament information from")} {lp.sources.map((s, i) => <span key={s.url}>{i ? ", " : ""}<a href={s.url} target="_blank" rel="noopener noreferrer">Liquipedia</a></span>)}{lp.sources.length > 0 && " (CC-BY-SA)"}{data.vlr && <>{lp.sources.length ? ", " : ""}<a href={`https://www.vlr.gg/event/${data.vlr}`} target="_blank" rel="noopener noreferrer">vlr.gg</a></>}.</p>
      )}
    </div>
  );
}
export default function StepPage({ data, lang }) {
  return <LangProvider lang={lang}><StepView data={data} lang={lang} /></LangProvider>;
}

function HubView({ steps, kickoff }) {
  const tr = useT();
  useAutoRefresh();
  return (
    <div className="wrap s27">
      <Top title={tr("The 2027 season")} crumbs={<><a href="/saison">{tr("The season's feed")}</a> › <span>{tr("The 2027 season")}</span></>} />
      {Object.entries(CIRCUITS).map(([c, title]) => (
        <section key={c} id={c}>
          <h2>{title}</h2>
          <div className="evgrid">{c === "emea" && kickoff && <KickoffCard k={kickoff} />}{STEPS.filter((s) => s.circuit === c).map((s) => { const x = steps.find((y) => y.id === s.id); return x ? <StepCard key={s.id} s={x} /> : (
            <a key={s.id} className="evcard s27card rg-emea" href={stepHref(s)}><span className="evtitle">{stepName(s, tr)}</span><span className="evmeta">{s.old[1]}</span></a>
          ); })}</div>
          {c === "emea" ? <Stage1 /> : <GcSeason />}
        </section>
      ))}
      <p className="hint">{tr("From the announced 2027 calendar. The months are a guide: the exact dates are still to come.")}</p>
    </div>
  );
}
export function SeasonHub({ steps, kickoff, lang }) {
  return <LangProvider lang={lang}><HubView steps={steps} kickoff={kickoff} /></LangProvider>;
}

/** The home page: what is being played and what comes next. */
export function HomeSteps({ season }) {
  const tr = useT();
  const list = season ? nextSteps(season.steps) : [];
  if (!list.length) return null;
  return (
    <section className="s27home">
      <h2><a href="/saison/2027">{tr("The 2027 season")}</a></h2>
      <div className="evgrid">{list.map((s) => <StepCard key={s.id} s={s} circuit />)}</div>
    </section>
  );
}

/** The calendar: the steps of the month shown. circuits: those the region picked keeps. */
export function MonthSteps({ season, month, circuits }) {
  const tr = useT();
  const list = season ? season.steps.filter((s) => circuits.includes(s.circuit) && inMonth(s, month.y, month.m)) : [];
  const kick = season && circuits.includes("kickoff") && kickoffInMonth(season.kickoff, month.y, month.m);
  if (!list.length && !kick) return null;
  return (
    <section className="s27month">
      <h2>{tr("Tournaments of the month")}</h2>
      <div className="s27chips">{kick && <a href={KICKOFF} className="s27chip emea"><b>EMEA Kickoff</b><small>VCT EMEA · {formatDates(season.kickoff, tr.lang)}</small></a>}{list.map((s) => (
        <a key={s.id} href={stepHref(s)} className={"s27chip " + s.circuit}><b>{stepName(s, tr)}</b><small>{CIRCUITS[s.circuit]} · {stepWhen(s, tr)}</small></a>
      ))}</div>
    </section>
  );
}
