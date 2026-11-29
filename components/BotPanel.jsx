"use client";
import { askConfirm } from "../lib/ask.js";

// The Discord bot's dashboard, in the editor's home. The home shows the bot's state (online, latency, server, members),
// shortcuts, and one card per module (switch, what it does, its state, "Configurer"); each module has its own page, and
// the "Commandes", "Sanctions", "Tickets", "Journal", "Statistiques" and "Réglages" pages sit in the menu.
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "./lang.jsx";
import { Skeleton } from "./visual.jsx";
import BotServer from "./BotServer.jsx";
import { DiscordMessage, EmbedBuilder, MessageEditor, ModuleCard, Picker, UsageHours } from "./BotDash.jsx";
import { CasesPage, CommandsPage, LogPage, TicketsPage } from "./BotPages.jsx";
import { ActivityPanel, MembersPage, TeamPanel } from "./BotMembers.jsx";
import { EditorAccessRoles } from "./BotAccess.jsx";
import { QuickSearch } from "./BotSearch.jsx";
import { MODULES, moduleState } from "../lib/botdash.js";
import { P } from "../lib/botperms.js";

const ANNOUNCE = [["start", "Match starts"], ["result", "Results"], ["image", "Results with picture"], ["transfers", "Transfers (free agents, signings)"], ["news", "News"]];
const KINDS = [["start", "Match start"], ["result", "Result"], ["reminder", "Reminder 15 min"], ["live", "Live score message"], ["poll", "Poll"], ["daily", "Evening summary"]];
const AUTO = [["reminder", "Reminder 15 minutes before each match"], ["daily", "Evening summary at 10 pm (the day's results)"], ["weekly", "Prediction ranking every Monday at 10 am"], ["liveEdit", "One message per live match, updated as it goes"], ["polls", "A poll \"Who wins?\" before the final rounds"], ["fanRoles", "Fans' roles: /suivre gives the team's role, mentioned at its matches"], ["recap", "The recap of a qualifier as soon as it ends"], ["threadMaps", "In each match's thread: every map's result, then the series'"], ["oracle", "Oracle of the week: every Monday, the server's best predictor gets the role"], ["games", "Games of the day every morning at 9, with yesterday's best"], ["weekRecap", "The week's recap as a picture every Monday at 11"], ["pronoDm", "Private reminder to predict (for those who asked with /rappelprono)"], ["qualified", "A picture each time a team qualifies for the next event"], ["motd", "Prediction of the day at noon, with buttons, and its result once played"], ["teamWeek", "The team of the week every Monday at noon (the best player per role)"], ["tiers", "Bronze, Silver and Gold predictor roles on the server, by points (once a day)"], ["closeMatch", "A message when a live match goes to overtime or to its deciding map"]];
// the automatic messages, by when they happen
const AUTO_GROUPS = [
  ["During the matches", ["reminder", "liveEdit", "threadMaps", "closeMatch", "polls"]],
  ["Every day", ["daily", "games", "motd", "pronoDm", "tiers"]],
  ["Every week", ["weekly", "oracle", "weekRecap", "teamWeek"]],
  ["As the events go", ["recap", "qualified", "fanRoles"]],
];
// the menu: the home, then the pages that are not a module
// a moderator (lib/staffaccess.js) has these pages only, and no module
const MOD_PAGES = ["home", "members", "cases", "tickets", "log", "stats"];
const PAGES = [["home", "🏠 Accueil"], ["commands", "⌨️ Commandes"], ["members", "👤 Membres"], ["cases", "⚖️ Sanctions"], ["tickets", "🎫 Tickets"], ["log", "📜 Journal"], ["stats", "📈 Statistiques"], ["settings", "⚙️ Réglages"]];
// the announcements module's tabs
const ANN_TABS = [["settings", "Salons et contenu"], ["auto", "Messages automatiques"], ["announce", "Écrire une annonce"], ["embeds", "Messages préparés (/embed)"], ["samples", "Exemples"], ["pin", "Message épinglé"]];
// the home's filter over the modules' cards
const MOD_FILTERS = [["all", "Tous"], ["on", "Activés"], ["todo", "À régler"], ["off", "Désactivés"]];
const inFilter = (f, st) => f === "all" || (f === "on" ? st !== "off" : f === "off" ? st === "off" : st === "setup" || st === "missing");
/** A CSV file the browser saves: rows of cells, ";" between them as French spreadsheets read it. */
function saveCsv(name, rows) {
  const cell = (v) => (/[";\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const when = (iso) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** One option as a switch, its whole row clickable. */
function Toggle({ checked, onChange, children, title, disabled = false }) {
  return (
    <label className={"btoggle" + (checked ? " on" : "")} title={title}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="btsw" aria-hidden="true" />
      <span className="btlabel">{children}</span>
    </label>
  );
}

/** A group of switches with how many are on, and "all" / "none". */
function Group({ title, on, total, onAll, children, wide = false }) {
  const tr = useT();
  return (
    <fieldset className={"bgroup" + (wide ? " wide" : "")}>
      <legend>{title} <small>{on}/{total}</small></legend>
      {onAll && <span className="bgall"><button type="button" className="linkbtn" onClick={() => onAll(true)}>{tr("All")}</button> · <button type="button" className="linkbtn" onClick={() => onAll(false)}>{tr("None")}</button></span>}
      <div className="bgitems">{children}</div>
    </fieldset>
  );
}

/** A Discord embed sent by the site (the examples, the pinned message), in the preview's shape. */
const asEmbed = (e) => ({
  title: e.title || "", color: e.color ? `#${Number(e.color).toString(16).padStart(6, "0")}` : "#ff4655", image: (e.image && e.image.url) || "",
  text: [e.description || "", e.footer ? `\n${e.footer.text}` : ""].join("").replace(/<t:(\d+):[a-zA-Z]>/g, (_, x) => new Date(Number(x) * 1000).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })),
  fields: (e.fields || []).map((f) => ({ name: f.name, value: String(f.value).replace(/<t:(\d+):[a-zA-Z]>/g, (_, x) => new Date(Number(x) * 1000).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })), inline: !!f.inline })),
});

/** The Discord bot's dashboard, in the editor's home. */
// a module's state in the side menu, said in words beside its coloured dot
const STATE_WORD = { ready: "prêt", setup: "à configurer", missing: "droit ou intent manquant", off: "désactivé" };

/** The page's address on the full-screen dashboard (/admin/bot?p=members). */
const pageFromUrl = () => (typeof window === "undefined" ? "home" : new URLSearchParams(window.location.search).get("p") || "home");
const urlOf = (p) => (p === "home" ? "/admin/bot" : `/admin/bot?p=${encodeURIComponent(p)}`);

/** full: the dashboard on its own page (/admin/bot), each page with its address; else open in the editor's home. */
export default function BotPanel({ full = false }) {
  const tr = useT();
  const [d, setD] = useState(null);
  const [s, setS] = useState(null);
  const [page, setPage] = useState(() => (full ? pageFromUrl() : "home"));
  const [memberQ, setMemberQ] = useState("");
  const [todoAt, setTodoAt] = useState(null);
  const [seek, setSeek] = useState(false); // the quick search (Ctrl + K)
  const [toast, setToast] = useState(null); // a new ticket, said while the dashboard is open
  const lastTicket = useRef("");
  const baseTitle = useRef("");
  const [startQ, setStartQ] = useState({ commands: "", cases: "" }); // the home's to-do box goes here, above the modules
  const [annTab, setAnnTab] = useState("settings");
  const [modFilter, setModFilter] = useState("all");
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [busy, setBusy] = useState(false);
  const [ann, setAnn] = useState({ title: "", text: "", embed: true, mention: false, at: "", color: "#ff4655", image: "", fields: [] });
  const [kind, setKind] = useState("start");
  const [sample, setSample] = useState(null);
  const [saved, setSaved] = useState(""); // the settings as last saved, to tell what changed
  useEffect(() => {
    if (page !== "mod:announce" || annTab !== "samples") return;
    setSample(null);
    fetch("/api/bot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sample", kind }) })
      .then((r) => r.json()).then((j) => setSample(j.sample || { error: j.error })).catch(() => setSample({ error: "Network error" }));
  }, [page, annTab, kind]);
  const load = useCallback((guild = "") => {
    fetch(`/api/bot${guild ? `?guild=${guild}` : ""}`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j) return;
      setD(j);
      setS((cur) => {
        if (cur) return { ...cur, guild: j.guild || cur.guild };
        const first = { ...j.settings, guild: j.guild || j.settings.guild };
        setSaved(JSON.stringify(first));
        return first;
      });
    }).catch(() => { /* offline */ });
  }, []);
  useEffect(() => { if (!d) load(); }, [d, load]);
  useEffect(() => { if (d && d.me && d.me.level === "moderator" && !MOD_PAGES.includes(page)) setPage("home"); }, [d, page]);
  // the full-screen page: the browser's back and forward buttons move between the pages
  useEffect(() => {
    if (!full) return undefined;
    const back = () => setPage(pageFromUrl());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [full]);
  const call = async (body, after) => {
    setBusy(true);
    setMsg({ ok: true, text: "" });
    try {
      const r = await fetch("/api/bot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      setMsg({ ok: true, text: j.message ? tr.server(j.message) : "" });
      if (after) after(j);
    } catch (e) { setMsg({ ok: false, text: tr.server(e.message) }); } finally { setBusy(false); }
  };
  const go = (p, tab) => {
    if (full && p !== page) window.history.pushState(null, "", urlOf(p));
    setPage(p); if (tab) setAnnTab(tab); setMsg({ ok: true, text: "" });
    if (full) window.scrollTo({ top: 0 });
  };
  const openMember = (id) => { setMemberQ(String(id)); go("members"); };
  const ready = !!d;
  // every minute while the page is seen: a new ticket is said (a note at the bottom, and the tab's title counts the waiting
  // ones), the open tickets and the errors of the day are refreshed in the menu and the shortcuts
  useEffect(() => {
    if (!d) return undefined;
    if (!baseTitle.current) baseTitle.current = document.title;
    const beat = async () => {
      if (document.visibilityState !== "visible") return;
      const j = await fetch("/api/bot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "pulse" }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!j) return;
      const key = j.last ? `${j.last.thread}` : "";
      if (lastTicket.current && key && key !== lastTicket.current) setToast({ thread: j.last.thread, subject: j.last.subject });
      lastTicket.current = key || lastTicket.current;
      document.title = j.waiting ? `(${j.waiting}) ${baseTitle.current}` : baseTitle.current;
      setD((x) => (x ? { ...x, logErrors: j.errors, ticketStats: { ...(x.ticketStats || {}), open: j.open } } : x));
    };
    beat();
    const id = setInterval(beat, 60000);
    return () => { clearInterval(id); if (baseTitle.current) document.title = baseTitle.current; };
  }, [ready]);
  // on the bot's own page, Ctrl + K (or Cmd + K) opens its quick search in place of the site's "Go to" (caught first);
  // in the editor's home, the site's keeps it and the button opens the bot's
  useEffect(() => {
    if (!full) return undefined;
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopImmediatePropagation(); setSeek(true); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [full]);
  const seekItems = d ? [
    ...PAGES.map(([k, l]) => ({ label: l.replace(/^\S+\s/, ""), icon: l.split(" ")[0], hint: "page", words: k, run: () => go(k) })),
    ...MODULES.map((m) => ({ label: m.name, icon: m.icon, hint: "module", words: m.text, run: () => go(`mod:${m.key}`) })),
    ...(d.commandCats || []).flatMap((g) => g.list.map((c) => ({ label: c.type === 1 ? `/${c.name}` : c.name, icon: c.type === 1 ? "⌨️" : "🖱️", hint: c.description || "menu clic droit", words: c.subs.map((x) => x.name).join(" "), run: () => { setStartQ((x) => ({ ...x, commands: c.name })); go("commands"); } }))),
    { label: "Écrire une annonce", icon: "📣", hint: "module Annonces", words: "annonce message publier", run: () => go("mod:announce", "announce") },
  ] : [];
  const set = (k, v) => setS((x) => ({ ...x, [k]: v }));
  const dirty = !!s && !!saved && JSON.stringify(s) !== saved;
  const save = () => call({ action: "save", ...s }, () => setSaved(JSON.stringify(s)));
  const pick = (label, key, list, prefix = "#") => <Picker label={label} items={list} value={s[key] || ""} onChange={(v) => { set(key, v); if (key === "guild") load(v); }} prefix={prefix} none={key !== "guild"} />;
  const toAdd = d && d.registered ? d.commands.filter((c) => !d.registered.includes(c.name)).length : null;
  // commands Discord still has that the bot no longer knows (former names, grouped commands): registering takes them away
  const toDrop = d && d.registered ? d.registered.filter((n) => !d.commands.some((c) => c.name === n)).length : 0;
  const missing = toAdd == null ? null : toAdd + toDrop;
  const max = d ? Math.max(1, ...d.usage.days.map((x) => x.n)) : 1;
  const cmdMax = d && d.usage.byCmd.length ? d.usage.byCmd[0].n : 1;
  const g = (d && d.gateway) || {};
  const guildName = d && s ? ((d.guilds || []).find((x) => x.id === s.guild) || {}).name || g.guildName || "" : "";
  const stateOf = (m) => moduleState(m, { server: d.server, settings: s, perms: d.botPerms, gateway: g, P });
  const modOnly = !!(d && d.me && d.me.level === "moderator");
  const mod = !modOnly && page.startsWith("mod:") ? MODULES.find((m) => m.key === page.slice(4)) : null;
  const toggleModule = (m, on) => call({ action: "module", key: m.key, on }, (j) => setD((x) => ({ ...x, server: j.server })));
  const settingsBar = (
    <div className={"bsavebar" + (dirty ? " dirty" : "")}>
      <span>{dirty ? tr("Changes not saved yet") : tr("Everything is saved")}</span>
      {dirty && <button type="button" className="btn" disabled={busy} onClick={() => setS(JSON.parse(saved))}>{tr("Undo the changes")}</button>}
      <button type="button" className="btn pri" disabled={busy || !dirty} onClick={save}>{tr("Save the bot's settings")}</button>
    </div>
  );
  return (
    <section>
      <div className={"einfo botpanel" + (full ? " full" : "")}>
        {!full && (
          <header className="bphead">
            <b>🤖 {tr("Discord bot")}</b>
            {d && <small>{g.on ? "🟢 en ligne" : "⚪ hors ligne"} · {d.usage.total} {tr("Uses (30 days)").toLowerCase()}</small>}
            <a className="btn small" href={urlOf(page)}>⛶ Plein écran</a>
          </header>
        )}
        {!d || !s ? <div className="botbody"><Skeleton lines={5} /></div> : (
          <div className="botbody">
            {/* the bot's state and the common actions, on every page */}
            <div className="bdash">
              <div className="bdstate">
                <span className={"bdot " + (g.on ? "on" : "off")} aria-hidden="true" />
                <b>{g.on ? "En ligne" : "Hors ligne"}</b>
                {g.on && g.ping != null && <span className="bmuted">{g.ping} ms</span>}
                {guildName && <span>· {guildName}</span>}
                {g.memberCount ? <span className="bmuted">· {Number(g.memberCount).toLocaleString("fr-FR").replace(/ /g, " ")} membres</span> : null}
                {!d.token && <span className="bbadge bad">jeton absent</span>}
                {d.error && <span className="bbadge bad">{tr.server(d.error)}</span>}
              </div>
              <div className="bdshort">
                {!modOnly && missing > 0 && <button type="button" className="btn small pri" disabled={busy} onClick={() => call({ action: "register" }, () => load(s.guild))}>⬆️ Enregistrer les commandes ({missing})</button>}
                <button type="button" className="btn small" onClick={() => setSeek(true)} title={full ? "Ctrl + K" : undefined}>🔎 Rechercher{full && <kbd>Ctrl K</kbd>}</button>
                {!modOnly && <button type="button" className="btn small" onClick={() => go("mod:announce", "announce")}>📣 Écrire une annonce</button>}
                <button type="button" className="btn small" onClick={() => go("cases")}>⚖️ Sanctions</button>
                <button type="button" className="btn small" onClick={() => go("tickets")}>🎫 Tickets{d.ticketStats && d.ticketStats.open ? ` (${d.ticketStats.open})` : ""}</button>
                {!modOnly && <button type="button" className="btn small" disabled={busy || !d.token} onClick={() => call({ action: "test" })}>✉️ Message de test</button>}
              </div>
            </div>
            <div className="blayout">
            <nav className="bnav" aria-label="Pages du bot">
              {PAGES.filter(([k]) => !modOnly || MOD_PAGES.includes(k)).map(([k, l]) => <button key={k} type="button" aria-current={page === k ? "page" : undefined} onClick={() => go(k)}>{l}{k === "log" && d.logErrors > 0 && <span className="bnavbadge" title="Erreurs du bot ces dernières 24 heures">{d.logErrors}<span className="sr-only"> erreurs en 24 heures</span></span>}</button>)}
              {!modOnly && <span className="bnavsep" aria-hidden="true">Modules</span>}
              {!modOnly && MODULES.map((m) => {
                const st = stateOf(m).state;
                return (
                  <button key={m.key} type="button" className="bnavmod" aria-current={page === `mod:${m.key}` ? "page" : undefined} onClick={() => go(`mod:${m.key}`)} title={STATE_WORD[st]}>
                    <span aria-hidden="true">{m.icon}</span> {m.name}<i className={`bsdot s-${st}`} aria-label={STATE_WORD[st]} />
                  </button>
                );
              })}
            </nav>
            <div className="bmain">

            {page === "home" && (
              <>
                <div ref={setTodoAt} className="btodoslot" />
                {modOnly && <p className="note">🛡️ Accès modérateur : membres, sanctions, tickets, journal et statistiques. Les réglages du bot sont pour les éditeurs.</p>}
                {!modOnly && (() => {
                  const states = MODULES.map((m) => stateOf(m).state);
                  const readyN = states.filter((x) => x === "ready").length;
                  return (
                    <div className="bmodbar">
                      <span className="bmodsum"><b>{readyN}/{MODULES.length}</b> modules prêts<i className="bmodmeter" aria-hidden="true"><i style={{ width: `${Math.round((readyN / MODULES.length) * 100)}%` }} /></i></span>
                      <div className="bmfilter" role="group" aria-label="Filtrer les modules">
                        {MOD_FILTERS.map(([k, l]) => {
                          const n = states.filter((x) => inFilter(k, x)).length;
                          return <button key={k} type="button" aria-pressed={modFilter === k} disabled={k !== "all" && !n} onClick={() => setModFilter(k)}>{l} <small>{n}</small></button>;
                        })}
                      </div>
                    </div>
                  );
                })()}
                {!modOnly && <div className="bmods">
                  {MODULES.filter((m) => inFilter(modFilter, stateOf(m).state)).map((m) => <ModuleCard key={m.key} m={m} state={stateOf(m)} busy={busy} onToggle={(on) => toggleModule(m, on)} onOpen={() => go(`mod:${m.key}`)} />)}
                </div>}
                <ActivityPanel guild={s.guild} go={go} onMember={openMember} todoAt={todoAt} missing={modOnly ? 0 : missing || 0} setup={modOnly ? [] : MODULES.map((m) => ({ ...m, ...stateOf(m) })).filter((m) => m.state === "setup" || m.state === "missing")} />
                {d.botPerms == null && d.token && <p className="hint">Les droits du bot sur le serveur n&apos;ont pas pu être lus : choisis le serveur dans Réglages.</p>}
              </>
            )}

            {mod && (
              <div className="bmodpage">
                <header className="bmodhead">
                  <button type="button" className="btn small" onClick={() => go("home")}>← Accueil</button>
                  <h3><span aria-hidden="true">{mod.icon}</span> {mod.name}</h3>
                  <Toggle checked={stateOf(mod).state !== "off"} disabled={busy} onChange={(on) => toggleModule(mod, on)}>{stateOf(mod).state !== "off" ? "Activé" : "Désactivé"}</Toggle>
                </header>
                <p className="hint">{mod.text}</p>
                {stateOf(mod).why && <p className={"note" + (stateOf(mod).state === "missing" ? " warn" : "")}>{stateOf(mod).why}</p>}
                {mod.key !== "announce" && <BotServer key={mod.key} section={mod.key} d={d} busy={busy} call={call} onSaved={(server) => setD((x) => ({ ...x, server }))} />}
                {mod.key === "logs" && <p className="hint"><button type="button" className="linkbtn" onClick={() => go("log")}>Voir le journal du bot →</button></p>}
                {mod.key === "tickets" && <p className="hint"><button type="button" className="linkbtn" onClick={() => go("tickets")}>Voir les tickets et leurs transcriptions →</button></p>}
                {mod.key === "moderation" && <p className="hint"><button type="button" className="linkbtn" onClick={() => go("cases")}>Voir le tableau des sanctions →</button></p>}
                {mod.key === "announce" && (
                  <>
                    <div className="tabs sub" role="tablist" aria-label="Annonces">
                      {ANN_TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={annTab === k} onClick={() => { setAnnTab(k); setMsg({ ok: true, text: "" }); }}>{l}</button>)}
                    </div>
                    {annTab === "settings" && (
                      <>
                        <div className="botgrid">
                          {d.token && pick(tr("Announcements channel"), "channel", d.channels)}
                          {d.token && pick(tr("Pinned message channel (today's matches, live)"), "pinChannel", d.channels)}
                          {d.token && pick(tr("Results channel (else the announcements one)"), "resultChannel", d.channels)}
                          {d.token && pick(tr("Transfers channel (else the announcements one)"), "transferChannel", d.channels)}
                          {d.token && pick(tr("Role to mention at a match start"), "role", d.roles, "@")}
                          <label className="f">{tr("When to mention it")}
                            <select value={s.roleWhen} onChange={(e) => set("roleWhen", e.target.value)}>
                              <option value="none">{tr("Never")}</option><option value="final">{tr("Final rounds only")}</option><option value="all">{tr("Every match")}</option>
                            </select>
                          </label>
                        </div>
                        <div className="bgroups">
                          <Group title={tr("What to post")} on={ANNOUNCE.filter(([k]) => s.announce[k]).length} total={ANNOUNCE.length}>
                            {ANNOUNCE.map(([k, l]) => <Toggle key={k} checked={!!s.announce[k]} onChange={(v) => set("announce", { ...s.announce, [k]: v })}>{tr(l)}</Toggle>)}
                          </Group>
                          <Group title={tr("Events")} on={Object.values(s.events).filter(Boolean).length} total={Object.keys(s.events).length}
                            onAll={(v) => set("events", Object.fromEntries(Object.keys(s.events).map((e) => [e, v])))}>
                            {Object.keys(s.events).map((e) => <Toggle key={e} checked={!!s.events[e]} onChange={(v) => set("events", { ...s.events, [e]: v })}>{tr(d.events[e] || e)}</Toggle>)}
                          </Group>
                        </div>
                        <p className="hint">{tr("Give the bot the right to see the channels and send messages there (and to pin, for the pinned message).")}</p>
                        {settingsBar}
                      </>
                    )}
                    {annTab === "auto" && (
                      <>
                        <div className="bgroups">
                          {AUTO_GROUPS.map(([title, keys]) => {
                            const list = AUTO.filter(([k]) => keys.includes(k));
                            return (
                              <Group key={title} title={tr(title)} on={list.filter(([k]) => s.auto[k]).length} total={list.length}>
                                {list.map(([k, l]) => <Toggle key={k} checked={!!s.auto[k]} onChange={(v) => set("auto", { ...s.auto, [k]: v })}>{tr(l)}</Toggle>)}
                              </Group>
                            );
                          })}
                        </div>
                        <div className="botgrid">
                          <label className="f">{tr("A thread for each match that starts")}
                            <select value={s.threads} onChange={(e) => set("threads", e.target.value)}>
                              <option value="none">{tr("Never")}</option><option value="final">{tr("Final rounds only")}</option><option value="all">{tr("Every match")}</option>
                            </select>
                          </label>
                        </div>
                        {settingsBar}
                      </>
                    )}
                    {annTab === "embeds" && <BotServer key="embeds" section="embeds" d={d} busy={busy} call={call} onSaved={(server) => setD((x) => ({ ...x, server }))} />}
                    {annTab === "samples" && (
                      <>
                        <div className="tabs sub" role="tablist" aria-label={tr("Examples")}>
                          {KINDS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}>{tr(l)}</button>)}
                        </div>
                        {!sample ? <Skeleton lines={3} /> : sample.error ? <p className="note">{tr.server(sample.error)}</p> : (
                          sample.poll
                            ? <DiscordMessage embeds={[{ title: `📊 ${sample.poll.question.text}`, text: `${tr("{n} hours", { n: sample.poll.duration })}`, color: "#5865f2" }]} buttons={sample.poll.answers.map((a) => ({ label: a.poll_media.text, style: "grey" }))} />
                            : <DiscordMessage content={(sample.content || "")} embeds={(sample.embeds || []).map(asEmbed)} />
                        )}
                        <p className="row" style={{ marginTop: 10 }}><button type="button" className="btn pri" disabled={busy || !d.token || !s.channel || !sample || !!sample.error} onClick={() => call({ action: "testkind", kind })}>{tr("Send this example as a test")}</button></p>
                        <p className="hint">{tr("Made with a real match of the site. The test is posted in the announcements channel, marked [TEST].")}</p>
                      </>
                    )}
                    {annTab === "announce" && (
                      <form className="acctform" onSubmit={(e) => { e.preventDefault(); call({ action: "announce", ...ann, at: ann.at ? new Date(ann.at).toISOString() : "", channel: s._annChannel || "" }, () => { setAnn((a) => ({ ...a, title: "", text: "", at: "", fields: [] })); load(s.guild); }); }}>
                        {d.token && pick(tr("Channel"), "_annChannel", d.channels)}
                        <div className="row">
                          <label className="chk"><input type="checkbox" checked={ann.embed} onChange={(e) => setAnn({ ...ann, embed: e.target.checked })} /> {tr("As a card (embed)")}</label>
                          <label className="chk"><input type="checkbox" checked={ann.mention} disabled={!s.role} onChange={(e) => setAnn({ ...ann, mention: e.target.checked })} /> {tr("Mention the role")}</label>
                        </div>
                        {ann.embed
                          ? <EmbedBuilder value={ann} vars={[["{server}", "le nom du serveur", "VCT EMEA"]]} content={ann.mention ? "@rôle" : ""} onChange={(v) => setAnn({ ...ann, ...v })} />
                          : <MessageEditor label={tr("Your message")} value={ann.text} max={1900} rows={5} vars={[["{server}", "le nom du serveur", "VCT EMEA"]]} onChange={(v) => setAnn({ ...ann, text: v })} />}
                        <label className="f">{tr("Send at (optional)")}<input type="datetime-local" value={ann.at} onChange={(e) => setAnn({ ...ann, at: e.target.value })} /></label>
                        <button type="submit" className="btn pri" disabled={busy || !d.token || !ann.text.trim()}>{ann.at ? tr("Schedule the announcement") : tr("Send the announcement")}</button>
                        {d.scheduled.length > 0 && (
                          <>
                            <h3 className="sub">{tr("Scheduled")} ({d.scheduled.length})</h3>
                            <ul className="ahhist">{d.scheduled.map((x) => <li key={x.id}><b>{when(x.at)}</b> · {x.label} <small>#{(d.channels.find((c) => c.id === x.channel) || {}).name || x.channel}</small> <button type="button" className="btn small danger" onClick={() => call({ action: "unschedule", id: x.id }, () => load(s.guild))}>{tr("Cancel")}</button></li>)}</ul>
                          </>
                        )}
                        <p className="hint">{tr("Announcements channel (default)")} : {(d.channels.find((c) => c.id === s.channel) || {}).name ? `#${d.channels.find((c) => c.id === s.channel).name}` : "–"}</p>
                      </form>
                    )}
                    {annTab === "pin" && (
                      <>
                        <DiscordMessage embeds={[asEmbed(d.pinPreview)]} />
                        <div className="row" style={{ marginTop: 10 }}>
                          <button type="button" className="btn pri" disabled={busy || !d.token || !s.pinChannel} onClick={() => call({ action: "pin-now" })}>{tr("Update it now")}</button>
                        </div>
                        <p className="hint">{tr("The bot updates it by itself every minute when something changes.")}</p>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {page === "commands" && <CommandsPage key={`c-${startQ.commands}`} startQ={startQ.commands} d={d} settings={s} busy={busy} call={call} onSaved={(j) => { setD((x) => ({ ...x, server: j.server })); setS((x) => ({ ...x, disabled: j.settings.disabled })); setSaved((old) => JSON.stringify({ ...JSON.parse(old || "{}"), disabled: j.settings.disabled })); }} />}
            {page === "members" && <MembersPage guild={s.guild} busy={busy} call={call} start={memberQ} />}
            {page === "cases" && <CasesPage key={`k-${startQ.cases}`} startQ={startQ.cases} guild={s.guild} busy={busy} call={call} onMember={openMember} />}
            {page === "tickets" && <TicketsPage guild={s.guild} onMember={openMember} />}
            {page === "log" && <LogPage />}

            {page === "settings" && (
              <>
                <EditorAccessRoles roles={(d.roles || []).filter((r) => r.id !== s.guild)} busy={busy} call={call} />
                <section className="bsect bbackup">
                  <h3 className="sub">💾 Sauvegarde des réglages</h3>
                  <p className="hint">Tout le réglage du bot dans un fichier : modules, salons et rôles choisis, messages, règles des commandes, tickets, AutoMod, annonces. Aucun secret n&apos;y figure (ni jeton, ni mot de passe). Garde-le avant un gros changement : on le remet en place ici.</p>
                  <div className="row">
                    <button type="button" className="btn" disabled={busy} onClick={() => call({ action: "backup" }, (j) => {
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(new Blob([JSON.stringify(j.backup, null, 2)], { type: "application/json" }));
                      a.download = `reglages-bot-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                    })}>⬇️ Télécharger la sauvegarde</button>
                    <label className="btn">⬆️ Restaurer une sauvegarde
                      <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => {
                        const file = e.target.files && e.target.files[0];
                        e.target.value = "";
                        if (!file) return;
                        let backup = null;
                        try { backup = JSON.parse(await file.text()); } catch { setMsg({ ok: false, text: "Ce fichier n'est pas lisible." }); return; }
                        if (!backup || backup.kind !== "vct-bot-backup") { setMsg({ ok: false, text: "Ce fichier n'est pas une sauvegarde des réglages du bot." }); return; }
                        if (!(await askConfirm(`Remplacer les réglages actuels par ceux de la sauvegarde du ${new Date(backup.at).toLocaleString("fr-FR")} ?`, { danger: true }))) return;
                        call({ action: "restore", backup }, (j) => { setD((x) => ({ ...x, server: j.server })); setS({ ...j.settings }); setSaved(JSON.stringify(j.settings)); });
                      }} />
                    </label>
                  </div>
                </section>
                <div className="botstate">
                  <span className={"bstate " + (d.publicKey ? "ok" : "bad")}>{d.publicKey ? "✅" : "⚠️"} {tr("Public key on the server")} : <b>{tr(d.publicKey ? "set" : "missing")}</b></span>
                  <span className={"bstate " + (d.token && !d.error ? "ok" : "bad")}>{d.token && !d.error ? "✅" : "⚠️"} {tr("Bot token on the server")} : <b>{tr(d.token ? (d.error ? "refused" : "set") : "missing")}</b></span>
                  <span className={"bstate " + (missing === 0 ? "ok" : "bad")}>{missing === 0 ? "✅" : "⚠️"} {tr("Commands on Discord")} : <b>{missing == null ? tr("unknown") : missing === 0 ? tr("up to date") : [toAdd ? tr("{n} to register", { n: toAdd }) : "", toDrop ? tr("{n} former ones taken away", { n: toDrop }) : ""].filter(Boolean).join(" · ")}</b></span>
                </div>
                <div className="botgrid">
                  {d.token && pick(tr("Server"), "guild", d.guilds)}
                  <label className="f">{tr("Bot language")}
                    <select value={s.lang} onChange={(e) => set("lang", e.target.value)}><option value="fr">Français</option><option value="en">English</option></select>
                  </label>
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <button type="button" className="btn" disabled={busy || !d.token} onClick={() => call({ action: "register" }, () => load(s.guild))}>{tr("Register the commands with Discord")}</button>
                  {d.invite && <a className="btn" href={d.invite} target="_blank" rel="noopener noreferrer">{tr("Give the bot these rights")} ↗</a>}
                </div>
                <p className="hint">{tr("The bot posts by itself once its token is set on the server (DISCORD_BOT_TOKEN) and a channel is chosen; until then the webhook keeps posting.")}</p>
                <p className="note">🛡️ {tr("Moderation, server and ticket commands: the bot needs the rights to kick, ban, time out, delete messages, manage channels, roles and threads. Its role must also sit above the members it acts on.")}</p>
                {settingsBar}
              </>
            )}

            {page === "stats" && (
              <>
                <TeamPanel guild={s.guild} onMember={openMember} />
                <div className="botstats">
                  <span><b>{d.usage.total}</b> {tr("Uses (30 days)").toLowerCase()}</span>
                  <span><b>{d.usage.users}</b> {tr("Users").toLowerCase()}</span>
                  <span><b>{d.usage.week}</b> {tr("This week").toLowerCase()}</span>
                  <span><b>{d.usage.clicks}</b> {tr("Prediction clicks").toLowerCase()}</span>
                  <span><b>{d.usage.follows}</b> {tr("Following a team").toLowerCase()}</span>
                  <span><b>{d.usage.links}</b> {tr("Tied to a site name").toLowerCase()}</span>
                </div>
                <UsageHours hours={d.hours} />
                <h3 className="sub">{tr("Uses per day (14 days)")}</h3>
                <div className="visitbars" role="img" aria-label={tr("Uses per day (14 days)")}>
                  {d.usage.days.map((x) => <div key={x.day} className="vbar" title={`${x.day} : ${x.n}`}><i style={{ height: `${Math.round((x.n / max) * 100)}%` }} /><small>{x.day.slice(8)}</small></div>)}
                </div>
                <div className="cols2">
                  <div>
                    <h3 className="sub">{tr("Most used commands (30 days)")}</h3>
                    {d.usage.byCmd.length === 0 ? <p className="note">{tr("No use yet.")}</p> : (
                      <ul className="hbars">{d.usage.byCmd.map((c) => <li key={c.cmd}><span>/{c.cmd.replace("pronostic-clic", "pronostic (clic)")}</span><i style={{ width: `${Math.round((c.n / cmdMax) * 100)}%` }} /><b>{c.n}</b></li>)}</ul>
                    )}
                  </div>
                  <div>
                    <h3 className="sub">{tr("Most followed teams")}</h3>
                    {d.usage.topFollows.length === 0 ? <p className="note">{tr("No use yet.")}</p> : (
                      <ul className="hbars">{d.usage.topFollows.map((f) => <li key={f.name}><span>{f.name}</span><i style={{ width: `${Math.round((f.n / d.usage.topFollows[0].n) * 100)}%` }} /><b>{f.n}</b></li>)}</ul>
                    )}
                  </div>
                </div>
                <p className="row" style={{ marginTop: 12 }}>
                  <button type="button" className="btn small" onClick={() => saveCsv(`bot-utilisations-${new Date().toISOString().slice(0, 10)}.csv`, [
                    ["Jour", "Utilisations"], ...d.usage.days.map((x) => [x.day, x.n]), [], ["Commande (30 jours)", "Utilisations"], ...d.usage.byCmd.map((c) => [`/${c.cmd}`, c.n]),
                    ...(d.hours && d.hours.total ? [[], ["Jour / heure (Paris)", ...Array.from({ length: 24 }, (_, h) => `${h} h`)], ...d.hours.grid.map((r, w) => [["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"][w], ...r])] : []),
                  ])}>⬇️ Télécharger en CSV</button>
                </p>
              </>
            )}
            {msg.text && <p className={msg.ok ? "okmsg" : "err"} role="status">{msg.text}</p>}
            {toast && (
              <div className="btoast" role="status">
                <span>🎫 Nouveau ticket : <b>{toast.subject || "Sans sujet"}</b></span>
                <button type="button" className="btn small pri" onClick={() => { setToast(null); go("tickets"); }}>Voir</button>
                <button type="button" className="btn small" onClick={() => setToast(null)} aria-label="Fermer l'alerte">✕</button>
              </div>
            )}
            {seek && <QuickSearch items={seekItems} onClose={() => setSeek(false)} onCase={(q) => { setStartQ((x) => ({ ...x, cases: q })); go("cases"); }} onMember={openMember} />}
            </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
