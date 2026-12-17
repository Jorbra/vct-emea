"use client";

import { useMemo, useState } from "react";
import { LangProvider, LangSwitch, useT } from "./lang.jsx";
import SiteNav from "./SiteNav.jsx";
import { ThemeSwitch } from "./theme.jsx";
import { EmeaMark } from "./Brand.jsx";
import LpImg from "./LpImg.jsx";
import { Crest } from "./Crest.jsx";
import LinkIcon from "./LinkIcon.jsx";
import SearchBar from "./SearchBar.jsx";
import { useAutoRefresh } from "./autoRefresh.js";
import { PartTabs } from "./Round10.jsx";
import { Flag } from "./TeamCard.jsx";
import { AgentIcon, AgentList, MapThumb, mapInfo } from "./Assets.jsx";
import { localeOf } from "../lib/i18n.js";
import { formatLine, roleText, broadcastTab } from "../lib/lpwords.js";

const factsOf = (lp) => (lp ? [["Series:", lp.series], ["Organizer:", lp.organizer], ["Type:", lp.type], ["Location:", lp.location], ["Venue:", lp.venue], ["Prize pool:", lp.prizePool], ["Start Date:", lp.start], ["End Date:", lp.end], ["Teams:", lp.teams], ["Tier:", lp.tier]].filter(([, v]) => v) : []);

function Head({ t }) {
  const tr = useT();
  const { lp } = t;
  return (
    <>
      <div className="topbar">
        <h1 className="brandh"><a className="homelink" href="/" title={tr("Home")}><EmeaMark /></a><span>{t.name}</span></h1>
        <SearchBar />
        <div className="prefs"><ThemeSwitch /><LangSwitch /></div>
      </div>
      <SiteNav />
      <nav className="crumbs" aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> › <span>{tr("Tournaments")}</span> › <span>{t.name}</span></nav>
      <div className="thead">
        {t.logo && <span className="thlogo"><LpImg f={t.logo} dark={t.logoDark} /></span>}
        <div>
          <div className="tname">{t.name}</div>
          {lp && lp.start && <div className="tsub">{lp.start}{lp.end && lp.end !== lp.start ? ` – ${lp.end}` : ""}</div>}
        </div>
      </div>
      {t.pending && <p className="note lpwait" role="status">{tr("Looking for this information…")}</p>}
      {t.updating && <p className="note lpwait" role="status">{tr("Updating this information…")}</p>}
      {t.partly && !t.pending && !t.updating && <span className="lpwait" hidden />}{/* a logo or a stage still to come: the page keeps itself up to date (autoRefresh.js) */}
      {!t.pending && !lp && !t.updating && <p className="note">{tr("No information found for now.")}</p>}
    </>
  );
}

function Results({ lp }) {
  const tr = useT();
  if (!lp.placements.length) return null;
  return (
    <section>
      <h2>{tr("Results")}</h2>
      <div className="tablewrap">
        <table>
          <thead><tr><th>{tr("Place")}</th><th>{tr("Team")}</th><th>{tr("Prize")}</th></tr></thead>
          <tbody>
            {lp.placements.map((p, i) => (
              <tr key={i}>
                <td className="nowrap"><b>{p.place}</b></td>
                <td><span className="tach"><LpImg f={p.logo} dark={p.logoDark} />{p.href ? <a href={p.href}>{p.team}</a> : p.team}</span></td>
                <td className="nowrap">{p.prize || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** The tournament's full logo, above its facts. The band is dark in both themes: the version for dark grounds goes there. */
function FullLogo({ lp }) {
  const [broken, setBroken] = useState(false);
  const f = lp.imageDark || lp.image;
  if (!f || broken) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="mark"><img src={`/api/lp-img?w=600&f=${encodeURIComponent(f)}`} alt="" onError={() => setBroken(true)} /></div>;
}

/** The tournament's links, its maps and the tournaments before and after it, as Liquipedia's box gives them. */
function MoreFacts({ lp }) {
  const tr = useT();
  const links = (lp.links || []).filter((l) => /^https?:\/\//i.test(l.url)); // from another site: only web addresses are shown
  const maps = lp.maps || [];
  const { prev = [], next = [] } = lp.chronology || {};
  const go = (t, side) => {
    if (!t) return <span />;
    const label = side === "prev" ? <>‹ {t.name}</> : <>{t.name} ›</>;
    return t.key ? <a className={side === "next" ? "r" : ""} href={"/tournament/" + t.key.split("/").map(encodeURIComponent).join("/")}>{label}</a> : <span className={side === "next" ? "r" : ""}>{label}</span>;
  };
  return (
    <>
      {links.length > 0 && (
        <>
          <h3>{tr("Links")}</h3>
          <div className="tilinks">
            {links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={tr(l.type)} aria-label={tr(l.type)}><LinkIcon type={l.type} /></a>)}
          </div>
        </>
      )}
      {maps.length > 0 && (
        <>
          <h3>{tr("Maps")}</h3>
          <div className="timaps">{maps.map((m) => (mapInfo(m) ? <a key={m} href={`/map/${encodeURIComponent(m.toLowerCase())}`}><MapThumb map={m} /></a> : <MapThumb key={m} map={m} />))}</div>
        </>
      )}
      {(prev.length > 0 || next.length > 0) && (
        <>
          <h3>{tr("Chronology")}</h3>
          <div className="chron">{Array.from({ length: Math.max(prev.length, next.length) }, (_, i) => <div key={i} style={{ display: "contents" }}>{go(prev[i], "prev")}{go(next[i], "next")}</div>)}</div>
        </>
      )}
    </>
  );
}

function Facts({ lp }) {
  const tr = useT();
  return (
    <div className="info tinfo">
      <FullLogo lp={lp} />
      <h3>{tr("Tournament information")}</h3>
      <dl>{factsOf(lp).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{tr(k)}</dt><dd>{v}</dd></div>)}</dl>
      <MoreFacts lp={lp} />
    </div>
  );
}

function Credit({ lp }) {
  const tr = useT();
  return (
    <p className="note">
      {tr("Tournament information from")} <a href={lp.url} target="_blank" rel="noopener noreferrer">Liquipedia</a> (CC-BY-SA), {tr("as of {date}", { date: lp.fetched.slice(0, 10) })}.
    </p>
  );
}

/** The page as before: the infobox and the prize table. */
function Classic({ t }) {
  const { lp } = t;
  return (
    <div className="wrap teampage">
      <Head t={t} />
      {lp && (
        <div className="cols">
          <main><Results lp={lp} /><Credit lp={lp} /></main>
          <aside><Facts lp={lp} /></aside>
        </div>
      )}
    </div>
  );
}

// ---- the full page

/** A team's logo and name, with a link when it has a page here. */
export function Team({ name, teams, right = false }) {
  const t = (teams && teams[name]) || {};
  if (!name) return <span className="ltteam muted">TBD</span>;
  const label = t.href ? <a href={t.href}>{name}</a> : <span>{name}</span>;
  // a team of the site (the 2027 season's steps): its own logo here, else Liquipedia's, else the site's default one
  const mark = t.site !== undefined && (t.site || !t.logo) ? <Crest team={{ name, logo: t.site }} /> : <LpImg f={t.logo} dark={t.logoDark} />;
  return <span className={"ltteam" + (right ? " right" : "")}>{right ? <>{label}{mark}</> : <>{mark}{label}</>}</span>;
}

const Person = ({ name, cc, people }) => <span className="ltperson"><Flag cc={cc} />{people && people[name] ? <a href={people[name]}>{name}</a> : name}</span>;

function whenText(at, lang) {
  if (!at) return "";
  const d = new Date(at);
  return new Intl.DateTimeFormat(localeOf(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(d);
}

/** A stage's or a round's name in the visitor's language: "Group A Matches" → "Groupe A", "Week 2" → "Semaine 2". */
function stageText(name, tr) {
  const n = String(name || "").replace(/\s+Matches$/i, "");
  const m = /^(Group|Week|Round|Day)\s+(.+)$/i.exec(n);
  if (m) return tr(`${m[1].charAt(0).toUpperCase()}${m[1].slice(1).toLowerCase()} {n}`, { n: m[2] });
  return tr(n);
}

const longDate = (d, locale) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : d);

/** Liquipedia's presentation: as written in English; in another language, a few lines from the infobox, the English text folded below. */
function About({ lp, name = "" }) {
  const tr = useT();
  if (!lp.about.length) return null;
  const text = lp.about.map((p, i) => <p key={i}>{p}</p>);
  const RUNS = "{name} runs from {start} to {end}.";
  if (tr.lang === "en" || tr(RUNS) === RUNS) return <section className="ltabout">{text}</section>; // a language without these lines: as written
  const locale = localeOf(tr.lang);
  const lines = [];
  if (lp.start && lp.end) lines.push(lp.location ? tr("{name} runs from {start} to {end} in {place}.", { name, start: longDate(lp.start, locale), end: longDate(lp.end, locale), place: lp.location }) : tr("{name} runs from {start} to {end}.", { name, start: longDate(lp.start, locale), end: longDate(lp.end, locale) }));
  if (lp.organizer) lines.push(tr("Organized by {org}.", { org: lp.organizer }));
  const n = parseInt(lp.teams, 10);
  if (n && lp.prizePool) lines.push(tr("{n} teams, {prize} in prize money.", { n, prize: lp.prizePool }));
  else if (n) lines.push(tr("{n} teams.", { n }));
  else if (lp.prizePool) lines.push(tr("{prize} in prize money.", { prize: lp.prizePool }));
  return (
    <section className="ltabout">
      {lines.length > 0 && <p>{lines.join(" ")}</p>}
      <details className="ltorig"><summary>{tr("Liquipedia's text (in English)")}</summary><div lang="en">{text}</div></details>
    </section>
  );
}

function Overview({ lp, name }) {
  const tr = useT();
  return (
    <div className="cols">
      <main>
        <About lp={lp} name={name} />
        {lp.format.length > 0 && (
          <section>
            <h2>{tr("Format")}</h2>
            <ul className="ltformat">{lp.format.map((l, i) => <li key={i} style={{ "--d": l.depth }} className={l.depth ? "" : "top"}>{formatLine(l.text, tr, tr.lang, localeOf(tr.lang))}</li>)}</ul>
          </section>
        )}
        <Results lp={lp} />
        <Credit lp={lp} />
      </main>
      <aside>
        <Facts lp={lp} />
      </aside>
    </div>
  );
}

/** One map of a match: its score, the two teams' agents and each player's K/D/A. */
function Game({ g, m, teams, people }) {
  const tr = useT();
  const side = (s) => (g.players || []).filter((p) => p[0] === s);
  const won = g.sa > g.sb ? "a" : g.sb > g.sa ? "b" : "";
  return (
    <div className="ltgame">
      <div className="ltgamehead">
        <span className={won === "a" ? "w" : ""}>{g.sa}</span>
        <MapThumb map={g.map} />
        <span className={won === "b" ? "w" : ""}>{g.sb}</span>
      </div>
      {(g.aa.length > 0 || g.ab.length > 0) && <div className="ltcomps"><AgentList list={g.aa} size={22} /><AgentList list={g.ab} size={22} /></div>}
      {(g.players || []).length > 0 && (
        <div className="ltbox">
          {["a", "b"].map((s) => (
            <table key={s} className="ltscore">
              <thead><tr><th>{s === "a" ? <Team name={m.a} teams={teams} /> : <Team name={m.b} teams={teams} />}</th><th title={tr("Kills / Deaths / Assists")}>K / D / A</th></tr></thead>
              <tbody>
                {side(s).map(([, name, agent, k, d, a], i) => (
                  <tr key={i}><td><span className="ltperson"><AgentIcon name={agent} size={20} />{people[name] ? <a href={people[name]}>{name}</a> : name}</span></td><td className="num">{k} / {d} / {a}</td></tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
    </div>
  );
}

function Veto({ m }) {
  const tr = useT();
  if (!m.veto.length) return null;
  const word = { ban: tr("bans"), pick: tr("picks"), decider: tr("decider") };
  return (
    <p className="ltveto"><b>{tr("Map veto")}</b> {m.veto.map((v, i) => (
      <span key={i} className={"v" + v.kind}>{v.kind === "decider" ? `${v.a} (${word.decider})` : `${m.a || "?"} ${word[v.kind]} ${v.a} · ${m.b || "?"} ${word[v.kind]} ${v.b}`}</span>
    ))}</p>
  );
}

function Match({ m, teams, people, lang }) {
  const tr = useT();
  const detail = m.games.length > 0 || m.veto.length > 0;
  const head = (
    <>
      <span className="ltwhen">{whenText(m.at, lang)}</span>
      <Team name={m.a} teams={teams} right />
      <span className="ltsc">{m.sa ?? "–"} : {m.sb ?? "–"}</span>
      <Team name={m.b} teams={teams} />
      <span className="ltbo">{m.bo ? `Bo${m.bo}` : ""}</span>
    </>
  );
  if (!detail) return <div className="ltmatch"><div className="ltrow">{head}</div></div>;
  return (
    <details className="ltmatch">
      <summary className="ltrow">{head}</summary>
      <div className="ltdetail">
        {m.games.map((g, i) => <Game key={i} g={g} m={m} teams={teams} people={people} />)}
        <Veto m={m} />
        {m.vlr && <p className="note"><a href={m.vlr} target="_blank" rel="noopener noreferrer">{tr("This match on vlr.gg")} ↗</a></p>}
      </div>
    </details>
  );
}

export function Matches({ lp, lang }) {
  const tr = useT();
  // one part per stage or round, in the order they first come (a bracket lists its matches branch by branch), by time within it
  const groups = new Map();
  for (const m of lp.matches) {
    const name = m.stage || tr("Matches");
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(m);
  }
  const stages = [...groups].map(([name, list]) => ({ name, list: [...list].sort((a, b) => (a.at || "~").localeCompare(b.at || "~")) }));
  if (!stages.length) return <p className="note">{tr("No match on this page yet.")}</p>;
  return (
    <div>
      <p className="hint">{tr("Open a match to see its maps, the agents and each player's numbers.")}</p>
      {stages.map((s, i) => (
        <section key={i}>
          <h2>{stageText(s.name, tr)}</h2>
          <div className="ltmatches">{s.list.map((m, j) => <Match key={j} m={m} teams={lp.logos} people={lp.people} lang={lang} />)}</div>
        </section>
      ))}
    </div>
  );
}

// Liquipedia's column titles in the words the site already translates
const COLS = { Match: "Matches", Game: "Maps" };
const STATUS = { up: "up", seedup: "up", stayup: "mid", stay: "mid", down: "down", staydown: "down" };

export function Standings({ lp }) {
  const tr = useT();
  return (
    <div className="ltgroups">
      {lp.standings.map((s) => (
        <section key={s.title} className="ltgroup">
          <h2>{stageText(s.title, tr)}</h2>
          <div className="tablewrap">
            <table>
              <thead><tr><th>#</th><th>{tr("Team")}</th>{s.columns.map((c, i) => <th key={i} className="num">{tr(COLS[c] || c)}</th>)}</tr></thead>
              <tbody>
                {s.rows.map((r, i) => (
                  <tr key={i} data-st={STATUS[r.status] || ""}>
                    <td className="nowrap"><b>{r.place}</b></td>
                    <td><Team name={r.team} teams={lp.logos} /></td>
                    {r.cells.map((c, j) => <td key={j} className="num nowrap">{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="hint"><span className="ltkey up" /> {tr("goes through")} <span className="ltkey down" /> {tr("out")}</p>
    </div>
  );
}

export function Teams({ lp }) {
  const tr = useT();
  // the countries of the players (main rosters), as Liquipedia's "Country Representation"
  const lands = useMemo(() => {
    const n = {};
    let all = 0;
    for (const p of lp.participants) for (const r of p.rosters) if (!r.title || /^main$/i.test(r.title)) for (const x of r.members) if (x.cc) { n[x.cc] = (n[x.cc] || 0) + 1; all++; }
    return { all, list: Object.entries(n).sort((a, b) => b[1] - a[1]) };
  }, [lp.participants]);
  return (
    <div>
      <div className="ltteams">
        {lp.participants.map((p) => (
          <div key={p.team} className="ltcard">
            <div className="ltcardhead"><Team name={p.team} teams={lp.logos} /></div>
            {(p.label || p.qualifier) && <div className="ltqual">{[tr(p.label), p.qualifier].filter(Boolean).join(" · ")}</div>}
            {p.rosters.map((r, i) => (
              <div key={i} className="ltroster">
                {r.title && <h4>{tr(r.title === "Subs" ? "Substitutes" : r.title)}</h4>}
                <ul>{r.members.map((x, j) => <li key={j}><Person name={x.name} cc={x.cc} people={lp.people} />{x.role && <span className="ltrole">{tr(x.role)}</span>}</li>)}</ul>
              </div>
            ))}
          </div>
        ))}
      </div>
      {lands.list.length > 1 && (
        <section>
          <h2>{tr("Players by country")}</h2>
          <div className="ltlands">{lands.list.map(([cc, n]) => <span key={cc}><Flag cc={cc} /> <b>{n}</b> <small>{Math.round((n / lands.all) * 100)} %</small></span>)}</div>
        </section>
      )}
    </div>
  );
}

const pct = (x) => `${Math.round(x * 100)} %`;
const numOf = (s) => { const n = parseFloat(String(s).replace(/[^\d.-]/g, "")); return Number.isFinite(n) ? n : -Infinity; };

/** A table of Liquipedia's Statistics page, sortable by any column. */
function StatTable({ table, lp }) {
  const tr = useT();
  const [sort, setSort] = useState(null);
  const col = (name) => table.columns.findIndex((c) => c.toLowerCase() === name);
  const iPlayer = col("player");
  const iTeam = col("team");
  const iAgents = col("agents");
  const iMap = col("map");
  const rows = sort == null ? table.rows : [...table.rows].sort((a, b) => numOf(b.cells[sort]) - numOf(a.cells[sort]) || String(a.cells[sort]).localeCompare(String(b.cells[sort])));
  const cell = (r, i) => {
    const v = r.cells[i];
    if (i === iPlayer) return <Person name={v} cc={r.cc} people={lp.people} />;
    if (i === iTeam) return <Team name={v.split(", ")[0]} teams={lp.logos} />;
    if (i === iAgents) return <AgentList list={v.split(", ").filter(Boolean)} size={20} />;
    if (i === iMap) return <MapThumb map={v} />;
    return v;
  };
  return (
    <section>
      <h2>{tr(table.title)}</h2>
      <div className="tablewrap">
        <table className="ltstats">
          <thead><tr>{table.columns.map((c, i) => <th key={i} className={i > iAgents && i > iTeam ? "num" : ""}><button type="button" className={"ltsort" + (sort === i ? " on" : "")} onClick={() => setSort(sort === i ? null : i)}>{tr(c)}</button></th>)}</tr></thead>
          <tbody>{rows.map((r, j) => <tr key={j}>{r.cells.map((_, i) => <td key={i} className={i > iAgents && i > iTeam ? "num nowrap" : "nowrap"}>{cell(r, i)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

/** The numbers counted from the matches' details, when Liquipedia has no Statistics page for the event. */
function Counted({ lp }) {
  const tr = useT();
  const c = lp.counted;
  return (
    <>
      {c.players.length > 0 && (
        <section>
          <h2>{tr("Player Statistics")}</h2>
          <div className="tablewrap">
            <table className="ltstats">
              <thead><tr><th>#</th><th>{tr("Player")}</th><th>{tr("Team")}</th><th>{tr("Agents")}</th><th className="num">{tr("Maps")}</th><th className="num">K</th><th className="num">D</th><th className="num">A</th><th className="num">K/D</th><th className="num">{tr("K/Map")}</th></tr></thead>
              <tbody>
                {c.players.map((p, i) => (
                  <tr key={p.name + p.team}>
                    <td>{i + 1}</td>
                    <td className="nowrap">{lp.people[p.name] ? <a href={lp.people[p.name]}>{p.name}</a> : p.name}</td>
                    <td className="nowrap"><Team name={p.team} teams={lp.logos} /></td>
                    <td className="nowrap"><AgentList list={p.agents.slice(0, 3)} size={20} /></td>
                    <td className="num">{p.maps}</td><td className="num">{p.k}</td><td className="num">{p.d}</td><td className="num">{p.a}</td>
                    <td className="num"><b>{p.kd.toFixed(2)}</b></td><td className="num">{(p.k / p.maps).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {c.agents.length > 0 && (
        <section>
          <h2>{tr("Agents picked")}</h2>
          <div className="ltagents">
            {c.agents.map((a) => (
              <div key={a.agent} className="ltagent"><AgentIcon name={a.agent} size={26} label /><span className="ltbar"><i style={{ width: pct(a.rate) }} /></span><b>{pct(a.rate)}</b></div>
            ))}
          </div>
          <p className="hint">{tr("Share of the teams' compositions with this agent.")}</p>
        </section>
      )}
      {c.maps.length > 0 && (
        <section>
          <h2>{tr("Maps")}</h2>
          <div className="tablewrap">
            <table>
              <thead><tr><th>{tr("Map")}</th><th className="num">{tr("Played")}</th><th className="num">{tr("Picked")}</th><th className="num">{tr("Banned")}</th><th className="num">{tr("Decider")}</th></tr></thead>
              <tbody>{c.maps.map((m) => <tr key={m.map}><td><MapThumb map={m.map} /></td><td className="num">{m.played}</td><td className="num">{m.picks}</td><td className="num">{m.bans}</td><td className="num">{m.deciders}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

export function Stats({ lp }) {
  const tr = useT();
  if (lp.stats.length) return <>{lp.stats.map((t, i) => <StatTable key={i} table={t} lp={lp} />)}<p className="hint">{tr("Click a column to sort.")}</p></>;
  return <Counted lp={lp} />;
}

export function Broadcast({ lp }) {
  const tr = useT();
  const [tab, setTab] = useState(0);
  const cur = lp.talent[tab] || lp.talent[0];
  return (
    <div>
      {lp.talent.length > 1 && <PartTabs value={String(tab)} onChange={(v) => setTab(Number(v))} label={tr("Broadcast")} items={lp.talent.map((x, i) => [String(i), broadcastTab(x.tab, tr, tr.lang)])} />}
      <div className="lttalent">
        {cur.roles.map((r) => (
          <section key={r.role}>
            <h3>{roleText(r.role, tr, tr.lang, localeOf(tr.lang))}</h3>
            <ul>{r.people.map((p) => <li key={p.id}><Person name={p.id} cc={p.cc} />{p.name && <small> ({p.name})</small>}</li>)}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** The page with everything Liquipedia shows: overview, matches with their details, groups, teams, numbers and broadcast. */
function Full({ t, lang }) {
  const tr = useT();
  const { lp } = t;
  const parts = lp ? [
    ["overview", tr("Overview")],
    lp.matches.length > 0 && ["matches", tr("Matches")],
    lp.standings.length > 0 && ["groups", tr("Standings")],
    lp.participants.length > 0 && ["teams", tr("Teams")],
    (lp.stats.length > 0 || lp.counted.players.length > 0 || lp.counted.maps.length > 0) && ["stats", tr("Stats")],
    lp.talent.length > 0 && ["broadcast", tr("Broadcast")],
  ].filter(Boolean) : [];
  const [part, setPart] = useState("overview");
  return (
    <div className="wrap teampage lttour">
      <Head t={t} />
      {lp && (
        <>
          {parts.length > 1 && <PartTabs value={part} onChange={setPart} label={tr("Tournament")} items={parts} />}
          {part === "overview" && <Overview lp={lp} name={t.name} />}
          {part === "matches" && <Matches lp={lp} lang={lang} />}
          {part === "groups" && <Standings lp={lp} />}
          {part === "teams" && <Teams lp={lp} />}
          {part === "stats" && <Stats lp={lp} />}
          {part === "broadcast" && <Broadcast lp={lp} />}
          {part !== "overview" && <Credit lp={lp} />}
        </>
      )}
    </div>
  );
}

function View({ t, full, lang }) {
  useAutoRefresh();
  // information saved before the matches were kept: the page as before until it is read again
  return full && t.lp && t.lp.complete ? <Full t={t} lang={lang} /> : <Classic t={t} />;
}

export default function LpTournamentPage({ t, full = false, lang }) {
  return <LangProvider lang={lang}><View t={t} full={full} lang={lang} /></LangProvider>;
}

