"use client";

import { useEffect, useState } from "react";
import { LangProvider, LangSwitch, useT } from "./lang.jsx";
import { ThemeSwitch } from "./theme.jsx";
import { EmeaMark } from "./Brand.jsx";
import SearchBar from "./SearchBar.jsx";
import SiteNav from "./SiteNav.jsx";
import { AgentIcon, MapThumb } from "./Assets.jsx";
import { EmptyState, SectionHead } from "./Round11.jsx";
import { AgentDuel } from "./Round13.jsx";
import { RoleMates } from "./Round14.jsx";
import { RoleShare, SortPick } from "./Round15.jsx";
import { AgentByEvent, RoleLeaders } from "./Round19.jsx";
import { AgentPodium } from "./Round24.jsx";

function Top({ title }) {
  const tr = useT();
  return (
    <>
      <div className="topbar">
        <h1 className="brandh"><a className="homelink" href="/" title={tr("Home")}><EmeaMark /></a><span>{title}</span></h1>
        <SearchBar />
        <div className="prefs"><ThemeSwitch /><LangSwitch /></div>
      </div>
      <SiteNav />
    </>
  );
}

const ROLE = { Duelist: "Duelist", Initiator: "Initiator", Controller: "Controller", Sentinel: "Sentinel" };

// ---- one agent

// the key each ability is on, as in the game, and what kind it is
const KEYS = { Grenade: "C", Ability1: "Q", Ability2: "E", Ultimate: "X", Passive: "" };
const KINDS = { Grenade: "Basic ability", Ability1: "Basic ability", Ability2: "Signature ability", Ultimate: "Ultimate", Passive: "Passive" };
// the game's colour codes in the texts (<debuffred>…</>, <teal>…</>…)
const TONES = { debuffred: "red", red: "red", teal: "teal", green: "teal", yellow: "gold", gold: "gold", orange: "gold", blue: "blue" };

/** An ability's text as the game writes it: paragraphs, its coloured words, its words in capitals kept bold. */
function AbilityText({ text }) {
  const paras = String(text || "").replace(/\r/g, "").split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean);
  const words = (t, key) => t.split(/(?<!\p{L})(\p{Lu}[\p{Lu}'’-]{2,}(?:\s+\p{Lu}[\p{Lu}'’-]{1,})*)(?!\p{L})/u).map((w, i) => (i % 2 ? <b key={`${key}-${i}`} className="abcap">{w}</b> : w));
  return paras.map((para, n) => {
    const parts = [];
    let last = 0;
    const re = /<([a-z]+)>([\s\S]*?)<\/\w*>/gi;
    let m;
    while ((m = re.exec(para))) {
      if (m.index > last) parts.push(...words(para.slice(last, m.index), `${n}-${last}`));
      parts.push(<span key={`${n}-t${m.index}`} className={"abtone " + (TONES[m[1].toLowerCase()] || "agc")}>{m[2]}</span>);
      last = m.index + m[0].length;
    }
    if (last < para.length) parts.push(...words(para.slice(last), `${n}-${last}`));
    return <p key={n}>{parts}</p>;
  });
}

/** The agent's abilities: a row of icons to pick one, its card below with the whole text, in the visitor's language. */
function Abilities({ list, color, name }) {
  const tr = useT();
  const [cur, setCur] = useState(0);
  if (!list || !list.length) return null;
  const fr = tr.lang === "fr";
  const x = list[Math.min(cur, list.length - 1)];
  const t = (fr ? x.fr : x.en) || x.en;
  // arrows move between the abilities, like the game's own page
  const onKey = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); setCur((c) => (c + 1) % list.length); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); setCur((c) => (c - 1 + list.length) % list.length); }
  };
  return (
    <section className="abil" style={{ "--agc": color || "var(--lime)" }}>
      <SectionHead icon="⚡" title={tr("Abilities")} />
      <div className="abtabs" role="tablist" aria-label={tr("Abilities of {agent}", { agent: name })} onKeyDown={onKey}>
        {list.map((y, i) => {
          const yt = (fr ? y.fr : y.en) || y.en;
          return (
            <button key={y.slot} type="button" role="tab" id={`ab-${y.slot}`} aria-selected={i === cur} aria-controls="abpanel" tabIndex={i === cur ? 0 : -1}
              className={"abtab" + (y.slot === "Ultimate" ? " ult" : "") + (i === cur ? " on" : "")} onClick={() => setCur(i)} title={yt.name}>
              <span className="abtabicon">{y.icon ? <img src={y.icon} alt="" width="44" height="44" loading="lazy" /> : null}</span>
              <span className="abtabkey">{KEYS[y.slot] || tr("Passive")}</span>
            </button>
          );
        })}
      </div>
      <div className="abpanel" id="abpanel" role="tabpanel" aria-labelledby={`ab-${x.slot}`} key={x.slot}>
        <div className="abbig">{x.icon ? <img src={x.icon} alt="" width="96" height="96" /> : null}</div>
        <div className="abbody">
          <small className="abkind">{KEYS[x.slot] ? <kbd>{KEYS[x.slot]}</kbd> : null}{tr(KINDS[x.slot] || "Ability")}</small>
          <h3>{t.name}</h3>
          <div className="abdesc"><AbilityText text={t.text} /></div>
        </div>
      </div>
      <p className="hint">{tr("Source: valorant-api.com.")}</p>
    </section>
  );
}

function Agent({ a }) {
  const tr = useT();
  // the picture shown in the banner: the classic portrait or the Mastery I pose
  const [look, setLook] = useState("classic");
  const pic = look === "pose" && a.pose ? a.pose : a.portrait;
  return (
    <div className="wrap teampage">
      <Top title={a.name} />
      <nav className="crumbs" aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> › <a href="/agent">{tr("Agents")}</a> › <span>{a.name}</span></nav>
      <div className={"aghero" + (look === "pose" ? " posed" : "")} style={{ "--agc": a.color || "var(--lime)", ...(pic ? { "--agimg": `url(${pic})` } : {}) }}>
        <div className="aghtext">
          {a.icon && <img src={a.icon} alt="" width="56" height="56" />}
          <h2>{a.name}</h2>
          {a.role && <span className="agrole">{tr(ROLE[a.role] || a.role)}{a.rank ? ` · ${tr("#{n} most picked", { n: a.rank })}` : ""}</span>}
          <div className="aghnums">
            <div><b>{a.picks}</b><span>{tr("maps picked")}</span></div>
            <div><b>{a.share}%</b><span>{tr("of the teams")}</span></div>
            <div><b>{a.pct}%</b><span>{tr("maps won")}</span></div>
          </div>
          {a.pose && (
            <div className="lookpick" role="group" aria-label={tr("Picture")}>
              <button type="button" className={look === "classic" ? "on" : ""} aria-pressed={look === "classic"} onClick={() => setLook("classic")}>{tr("Classic")}</button>
              <button type="button" className={look === "pose" ? "on" : ""} aria-pressed={look === "pose"} onClick={() => setLook("pose")}>{tr("Mastery I")}</button>
            </div>
          )}
        </div>
      </div>
      <Abilities list={a.abilities} color={a.color} name={a.name} />
      <AgentByEvent list={a.byEvent} color={a.color} />
      {a.picks === 0 ? <EmptyState text={tr("Not played on the site's events yet.")} /> : (
        <div className="cols">
          <main>
            <AgentPodium best={a.best} agent={a.name} />
            <section>
              <SectionHead icon="🗺️" title={tr("Where it is picked")} />
              <div className="agmaps">{a.maps.map((m) => (
                <a key={m.map} href={`/map/${encodeURIComponent(m.map.toLowerCase())}`} className="agmaprow">
                  <MapThumb map={m.map} />
                  <span className="agbar"><i style={{ width: `${m.pct}%` }} /></span>
                  <b>{m.pct}%</b>
                </a>
              ))}</div>
              <p className="hint">{tr("The share of teams that picked it on each map.")}</p>
            </section>
          </main>
          <aside>
            <section>
              <SectionHead icon="⭐" title={tr("Best players")} />
              {a.best.length === 0 ? <p className="hint">{tr("2 maps on it at least.")}</p> : (
                <ol className="agbest">{a.best.map((p) => <li key={p.slug}><a href={`/player/${p.slug}`}>{p.name}</a><span>{p.r != null ? p.r.toFixed(2) : "–"}</span><small>{p.maps} {tr("maps")} · {p.acs ?? "–"} ACS</small></li>)}</ol>
              )}
            </section>
            {(a.teams || []).length > 0 && (
              <section>
                <SectionHead icon="👥" title={tr("Teams that play it most")} />
                <ol className="agbest">{a.teams.map((t) => <li key={t.slug}><a href={`/team/${t.slug}`}>{t.name}</a><span>{t.won}–{t.played - t.won}</span><small>{t.played} {tr("maps")}</small></li>)}</ol>
              </section>
            )}
          </aside>
        </div>
      )}
      {a.pose && (
        <section className="agposes">
          <SectionHead icon="🖼️" title={tr("Poses")} />
          <div>
            <figure style={{ "--agc": a.color || "var(--lime)" }}><img src={a.portrait} alt={`${a.name} · ${tr("Classic")}`} loading="lazy" /><figcaption>{tr("Classic")}</figcaption></figure>
            <figure style={{ "--agc": a.color || "var(--lime)" }}><img src={a.pose} alt={`${a.name} · ${tr("Mastery I")}`} loading="lazy" /><figcaption>{tr("Mastery I")} <small>{tr("Agent Mastery reward")}</small></figcaption></figure>
          </div>
          <p className="hint">{tr("Mastery pose: official VALORANT wiki.")}</p>
        </section>
      )}
      <RoleMates name={a.name} role={a.role} />
      <p className="note">{tr("From vlr.gg's tables of the site's events. Pictures: valorant-api.com.")}</p>
    </div>
  );
}
export const AgentPage = (p) => <LangProvider lang={p.lang}><Agent {...p} /></LangProvider>;

// ---- every agent's abilities in one table (preview « agtable »)

const SLOTS = ["Grenade", "Ability1", "Ability2", "Ultimate"];
const ROLE_ORDER = ["Duelist", "Initiator", "Controller", "Sentinel"];
// the game's role icons (valorant-api.com, light copies in public/va/roles/), drawn in the colour of the text around them
const ROLE_PIC = { Duelist: "duelist", Initiator: "initiator", Controller: "controller", Sentinel: "sentinel" };
export function RoleIcon({ role }) {
  return ROLE_PIC[role] ? <span className="roleico" aria-hidden="true" style={{ "--ri": `url(/va/roles/${ROLE_PIC[role]}.webp)` }} /> : null;
}
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Each agent on a row: its role, its four abilities (icon, key, name, what it does in a sentence; a click shows the whole
 * texts) and the site's numbers. A search box (agent, ability, words), and the agents grouped by role when sorted so. */
function AgentTable({ list, role, sort }) {
  const tr = useT();
  const fr = tr.lang === "fr";
  const [q, setQ] = useState("");
  // the rows opened to their whole texts, and the texts read so far: { key: abilities | "loading" | "failed" }
  const [open, setOpen] = useState({});
  const [full, setFull] = useState({});
  const toggle = (k) => {
    setOpen((o) => ({ ...o, [k]: !o[k] }));
    if (full[k] && full[k] !== "failed") return;
    setFull((f) => ({ ...f, [k]: "loading" }));
    fetch(`/api/agent-abilities?k=${encodeURIComponent(k)}`).then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setFull((f) => ({ ...f, [k]: j.abilities })), () => setFull((f) => ({ ...f, [k]: "failed" })));
  };
  const words = fold(q).split(/\s+/).filter(Boolean);
  const hay = (a) => fold([a.name, tr(ROLE[a.role] || a.role), ...a.abilities.flatMap((x) => { const t = (fr ? x.fr : x.en) || x.en; return [t.name, t.short]; })].join(" "));
  const byRole = (x) => (ROLE_ORDER.indexOf(x.role) < 0 ? 9 : ROLE_ORDER.indexOf(x.role));
  const rows = (role ? list.filter((a) => a.role === role) : list).filter((a) => words.every((w) => hay(a).includes(w))).slice().sort(
    sort === "win" ? (x, y) => (y.pct ?? -1) - (x.pct ?? -1) || y.picks - x.picks
      : sort === "name" ? (x, y) => x.name.localeCompare(y.name)
        : sort === "role" ? (x, y) => byRole(x) - byRole(y) || y.picks - x.picks || x.name.localeCompare(y.name)
          : (x, y) => y.picks - x.picks || x.name.localeCompare(y.name));
  const top = Math.max(1, ...list.map((a) => a.share || 0));
  const row = (a) => {
    const t = open[a.key] ? full[a.key] : null;
    return (
      <tr key={a.key} className={open[a.key] ? "agtopen" : ""} style={{ "--agc": a.color || "var(--lime)" }}>
        <th scope="row" className="agtwho">
          <a href={`/agent/${a.key}`}>
            {a.icon ? <img src={a.icon} alt="" width="40" height="40" loading="lazy" /> : null}
            <span><b>{a.name}</b><small>{a.role ? <><RoleIcon role={a.role} />{tr(ROLE[a.role] || a.role)}</> : ""}</small></span>
          </a>
          <button type="button" className="agtmore" aria-expanded={!!open[a.key]} onClick={() => toggle(a.key)}>{open[a.key] ? `▴ ${tr("Shorter")}` : `▾ ${tr("Read all")}`}</button>
        </th>
        {SLOTS.map((slot) => {
          const x = a.abilities.find((y) => y.slot === slot);
          if (!x) return <td key={slot} className="agtab none">–</td>;
          const s = (fr ? x.fr : x.en) || x.en;
          const whole = Array.isArray(t) ? t.find((y) => y.slot === slot) : null;
          const wt = whole ? (fr ? whole.fr : whole.en) || whole.en : null;
          return (
            <td key={slot} className={"agtab" + (slot === "Ultimate" ? " ult" : "")}>
              <button type="button" className="agtabhead" onClick={() => toggle(a.key)} title={open[a.key] ? tr("Shorter") : tr("Read all")}>
                {x.icon ? <img src={x.icon} alt="" width="30" height="30" loading="lazy" /> : null}
                <kbd>{KEYS[slot]}</kbd>
                <b>{s.name}</b>
              </button>
              {wt ? <div className="agtabfull abdesc"><AbilityText text={wt.text} /></div>
                : <span className="agtabtext">{open[a.key] && t === "loading" ? tr("Loading…") : s.short}</span>}
            </td>
          );
        })}
        <td className="agtnums">
          {a.picks ? (
            <>
              <span className="agtbar" title={tr("Share of the teams that played it")}><i style={{ width: `${Math.round((a.share / top) * 100)}%` }} /></span>
              <span><b>{a.share}%</b> {tr("of the teams")}</span>
              {a.pct != null && <span><b>{a.pct}%</b> {tr("maps won")}</span>}
              {a.maps.length > 0 && <span className="agtmaps">{a.maps.map((m) => <a key={m.map} href={`/map/${encodeURIComponent(m.map.toLowerCase())}`} title={tr("{pct}% of the teams play it on {map}", { pct: m.pct, map: m.map })}>{m.map} <small>{m.pct}%</small></a>)}</span>}
            </>
          ) : <span className="muted">{tr("Not played yet")}</span>}
        </td>
      </tr>
    );
  };
  // grouped by role: a heading row before each role's agents
  const body = [];
  let last = null;
  for (const a of rows) {
    if (sort === "role" && a.role !== last) {
      last = a.role;
      const n = rows.filter((x) => x.role === a.role).length;
      body.push(<tr key={`role-${a.role}`} className="agtrole"><th colSpan={6} scope="rowgroup"><RoleIcon role={a.role} />{tr(ROLE[a.role] || a.role || "Other")} <small>{n}</small></th></tr>);
    }
    body.push(row(a));
  }
  return (
    <div className="agtablewrap">
      <div className="agtsearch">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Agent, ability, word (smoke, wall, heal…)")} aria-label={tr("Search the agents and their abilities")} />
        <small>{tr("{n} agents", { n: rows.length })}</small>
      </div>
      {!rows.length ? <EmptyState text={tr("No agent.")} /> : (
        <div className="agtscroll">
          <table className="agtable">
            <thead>
              <tr>
                <th scope="col" className="agtwho">{tr("Agent")}</th>
                {["C", "Q", "E", "X"].map((k) => <th key={k} scope="col" className="agtabil"><kbd>{k}</kbd>{k === "X" ? ` ${tr("Ultimate")}` : ""}</th>)}
                <th scope="col" className="agtnums">{tr("On the site's events")}</th>
              </tr>
            </thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      )}
      <p className="hint">{tr("Abilities in short: a click shows their whole text. Source: valorant-api.com, read again every day.")}</p>
    </div>
  );
}

// ---- every agent

/** A card's two pictures: the one shown and the one on hover. */
const cardPics = (a, look) => {
  const main = look === "pose" && a.pose ? a.pose : a.portrait;
  const other = look === "pose" && a.pose ? a.portrait : a.pose;
  return { ...(main ? { "--agimg": `url(${main})` } : {}), ...(other ? { "--agpose": `url(${other})` } : {}) };
};

function Agents({ list, leaders = {}, kit = [], view: firstView = "cards" }) {
  const tr = useT();
  // a role to show only its agents
  const [role, setRole] = useState("");
  const roles = [...new Set([...list, ...kit].map((x) => x.role).filter(Boolean))];
  const [sort, setSort] = useState(firstView === "table" ? "role" : "picks");
  // the cards or the table of abilities (preview « agtable »), kept in the address so it can be shared
  const [view, setViewState] = useState(firstView === "table" ? "table" : "cards");
  const setView = (v) => { setViewState(v); setSort((x) => (v === "table" && x === "picks" ? "role" : v === "cards" && x === "role" ? "picks" : x)); try { const u = new URL(location.href); if (v === "table") u.searchParams.set("vue", "competences"); else u.searchParams.delete("vue"); history.replaceState(null, "", u); } catch { /* address unchanged */ } };
  // the cards' picture: the classic portrait or the Mastery I pose (the other one shows on hover), remembered on this device
  const [look, setLookState] = useState("classic");
  useEffect(() => { try { if (localStorage.getItem("vct-agent-look") === "pose") setLookState("pose"); } catch { /* not remembered */ } }, []);
  const setLook = (v) => { setLookState(v); try { localStorage.setItem("vct-agent-look", v); } catch { /* not remembered */ } };
  const shown = (role ? list.filter((x) => x.role === role) : list).slice().sort(sort === "win" ? (x, y) => y.pct - x.pct || y.picks - x.picks : sort === "name" ? (x, y) => x.name.localeCompare(y.name) : (x, y) => y.picks - x.picks);
  return (
    <div className="wrap teampage">
      <Top title={tr("Agents")} />
      <p className="note">{tr("The agents played on the site's events, most picked first.")} <a className="btn" href="/agent/duel">⚔️ {tr("Compare two agents")}</a></p>
      {list.length === 0 && !kit.length ? <EmptyState text={tr("Not played on the site's events yet.")} /> : (
        <div className={"agviews" + (view === "table" ? " astable" : "")}>
        {kit.length > 0 && (
          <div className="viewpick ft-agtable" role="group" aria-label={tr("View")}>
            <button type="button" className={view === "cards" ? "on" : ""} aria-pressed={view === "cards"} onClick={() => setView("cards")}>🃏 {tr("Cards")}</button>
            <button type="button" className={view === "table" ? "on" : ""} aria-pressed={view === "table"} onClick={() => setView("table")}>⚡ {tr("All the abilities")}</button>
          </div>
        )}
        <div className="chips rolechips" role="group" aria-label={tr("Role")}>
          <button type="button" className={role ? "" : "on"} aria-pressed={!role} onClick={() => setRole("")}>{tr("All")}</button>
          {roles.map((r) => <button key={r} type="button" className={role === r ? "on" : ""} aria-pressed={role === r} onClick={() => setRole(r)}><RoleIcon role={r} />{tr(r)}</button>)}
          <div className="lookpick inline agcardsonly" role="group" aria-label={tr("Picture")}>
            <button type="button" className={look === "classic" ? "on" : ""} aria-pressed={look === "classic"} onClick={() => setLook("classic")}>{tr("Classic")}</button>
            <button type="button" className={look === "pose" ? "on" : ""} aria-pressed={look === "pose"} onClick={() => setLook("pose")}>{tr("Mastery I")}</button>
          </div>
          <SortPick value={sort} onChange={setSort} items={[["picks", tr("Most picked")], ["win", tr("Best win rate")], ["name", tr("A to Z")], ...(view === "table" ? [["role", tr("By role")]] : [])]} />
        </div>
        {kit.length > 0 && view === "table" && <div className="ft-agtable agtableview"><AgentTable list={kit} role={role} sort={sort} /></div>}
        <div className="agcardsonly">
          {list.length === 0 ? <EmptyState text={tr("Not played on the site's events yet.")} /> : (
            <>
            <RoleShare list={list} />
            <RoleLeaders roles={leaders} />
            <div className="aggrid">{shown.map((a) => (
              <a key={a.key} href={`/agent/${a.key}`} className={"agcard" + (a.pose ? " haspose" : "") + (look === "pose" && a.pose ? " posed" : "")} style={{ "--agc": a.color || "var(--lime)", ...cardPics(a, look) }}>
                <b>{a.name}</b>
                <small>{a.role ? tr(ROLE[a.role] || a.role) : ""}</small>
                <span>{a.share}% {tr("of the teams")} · {a.pct}% {tr("won")}</span>
              </a>
            ))}</div>
            </>
          )}
        </div>
        </div>
      )}
    </div>
  );
}
export const AgentsPage = (p) => <LangProvider lang={p.lang}><Agents {...p} /></LangProvider>;

// ---- every map

function Maps({ list: all }) {
  const tr = useT();
  const [sort, setSort] = useState("played");
  const list = all.slice().sort(sort === "attack" ? (x, y) => (y.attack ?? -1) - (x.attack ?? -1) : sort === "name" ? (x, y) => x.name.localeCompare(y.name) : (x, y) => y.played - x.played || x.name.localeCompare(y.name));
  return (
    <div className="wrap teampage">
      <Top title={tr("Maps")} />
      <p className="note">{tr("The maps of the pool, most played on the site's events first.")}</p>
      <div className="chips rolechips"><SortPick value={sort} onChange={setSort} items={[["played", tr("Most played")], ["attack", tr("Attack-sided first")], ["name", tr("A to Z")]]} /></div>
      <div className="mpgrid">{list.map((m) => (
        <a key={m.key} href={`/map/${m.key}`} className={"mpcard" + (m.played ? "" : " unplayed")} style={{ "--mpimg": `url(${m.splash})` }}>
          <img className="mpmini" src={m.icon} alt="" loading="lazy" />
          <b>{m.name}</b>
          <small>{m.played ? `${m.played} ${tr("maps played")}` : tr("Not played yet")}{m.attack != null ? ` · ${tr("Attack")} ${m.attack}%` : ""}</small>
          {m.agents.length > 0 && <span className="aglist">{m.agents.map((a) => <AgentIcon key={a.name} name={a.name} size={24} />)}</span>}
        </a>
      ))}</div>
    </div>
  );
}
export const MapsPage = (p) => <LangProvider lang={p.lang}><Maps {...p} /></LangProvider>;

// ---- two agents side by side

function Duel({ duel, all }) {
  const tr = useT();
  return (
    <div className="wrap teampage">
      <Top title={tr("Agent duel")} />
      <nav className="crumbs" aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> › <a href="/agent">{tr("Agents")}</a> › <span>{tr("Agent duel")}</span></nav>
      <AgentDuel duel={duel} all={all} />
    </div>
  );
}
export const AgentDuelPage = (p) => <LangProvider lang={p.lang}><Duel {...p} /></LangProvider>;
