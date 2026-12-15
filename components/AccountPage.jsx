"use client";
import { askConfirm } from "../lib/ask.js";

import { useCallback, useEffect, useState } from "react";
import { LangProvider, LangSwitch, useT } from "./lang.jsx";
import { ThemeSwitch } from "./theme.jsx";
import { EmeaMark } from "./Brand.jsx";
import SearchBar from "./SearchBar.jsx";
import SiteNav from "./SiteNav.jsx";
import { accountName, applyAccount, deviceFavorites, deviceToken, forgetAccount } from "./account.js";
import { readPlayers } from "./players.js";
import { followLook } from "./look.js";

async function post(body) {
  const r = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

/** Create an account or sign in: the same form, with one word of difference. */
function Door({ onIn }) {
  const tr = useT();
  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  async function send(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const theme = document.documentElement.dataset.themeMode;
      const j = await post({ action: mode, name, password, token: deviceToken(), favorites: deviceFavorites(), prefs: { lang: tr.lang, ...(theme ? { theme } : {}), players: readPlayers() } });
      applyAccount(j.account);
      followLook(j.account);
      setPassword("");
      onIn(j.account.name);
    } catch (x) {
      setErr(tr.server(x.message));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="acctbox">
      <div className="tabs sub" role="tablist" aria-label={tr("My account")}>
        <button type="button" role="tab" aria-selected={signup} onClick={() => { setMode("signup"); setErr(""); }}>{tr("Create an account")}</button>
        <button type="button" role="tab" aria-selected={!signup} onClick={() => { setMode("login"); setErr(""); }}>{tr("Log in")}</button>
      </div>
      <form onSubmit={send} className="acctform">
        <label className="f">{tr("Your name")}
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={20} />
        </label>
        <label className="f">{tr("Password")}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : 1} maxLength={200} />
        </label>
        {signup && <p className="hint">{tr("3 to 20 letters or numbers for the name, at least 8 characters for the password. No e-mail is asked: remember your password. If you lose it, ask the site's editors for a new one.")}</p>}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn pri" type="submit" disabled={busy}>{signup ? tr("Create my account") : tr("Log in")}</button>
      </form>
    </section>
  );
}

/** For the main account: who can open the editor. */
function EditorAccessPanel() {
  const tr = useT();
  const [roles, setRoles] = useState([]);
  const [name, setName] = useState("");
  const [note, setNote] = useState({ ok: true, text: "" });
  useEffect(() => {
    fetch("/api/accounts").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setRoles(j.roles); }).catch(() => { /* offline */ });
  }, []);
  async function give(who, role) {
    setNote({ ok: true, text: "" });
    const r = await fetch("/api/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "role", name: who, role }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) { setNote({ ok: false, text: tr.server(j.error || "Network error") }); return; }
    setRoles(j.roles);
    setName("");
    setNote({ ok: true, text: tr.server(j.message) });
  }
  return (
    <section className="acctbox">
      <h2>{tr("Editor access")}</h2>
      <p className="hint">{tr("Write the exact name of an account on the site. It can then open the editor as soon as it is signed in. It takes effect at once.")}</p>
      <form className="acctform" onSubmit={(e) => { e.preventDefault(); give(name, "editor"); }}>
        <label className="f">{tr("Account name")}<input value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>
        <button className="btn pri" type="submit" disabled={!name.trim()}>{tr("Give editor access")}</button>
      </form>
      {note.text && <p className={note.ok ? "hint" : "err"} role="status">{note.text}</p>}
      {roles.length > 0 && (
        <ul className="acctroles">
          {roles.map((r) => (
            <li key={r.name}>
              <b>{r.name}</b> <small>{r.role === "owner" ? tr("Main account") : r.role === "moderator" ? tr("Moderator (bot only)") : tr("Editor")}</small>
              {(r.role === "editor" || r.role === "moderator") && <button type="button" className="btn" onClick={() => give(r.name, "")}>{tr("Take away")}</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The account tied to Discord (lib/accountdiscord.js): a code for /lier, then the Discord name, and a way to undo it. */
// how "Lier avec Discord" went, said on the way back (app/api/discord-link: /compte?discord=…)
const LINK_RESULT = {
  ok: [true, "Your Discord account is linked."],
  cancelled: [false, "Linking cancelled on Discord: nothing changed."],
  expired: [false, "The link took too long or came from another browser: try again."],
  error: [false, "Discord did not answer as expected: try again, or use the code with /lier."],
  unavailable: [false, "Linking with Discord in one click is not set up on the site yet: use the code with /lier."],
  signin: [false, "Sign in to your account first, then link Discord."],
};

function DiscordPanel({ discord, oauth, onChange }) {
  const tr = useT();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState(null);
  // back from Discord: say how it went once, then take it off the address
  useEffect(() => {
    try {
      const u = new URL(window.location.href);
      const r = u.searchParams.get("discord");
      if (!r) return;
      if (LINK_RESULT[r]) setResult(LINK_RESULT[r]);
      u.searchParams.delete("discord");
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch { /* an old browser: nothing said */ }
  }, []);
  async function ask(action) {
    setErr("");
    try {
      const j = await post({ action });
      if (action === "discord-code") { setCode(j.code); setCopied(false); } else { setCode(""); onChange(); }
    } catch (x) { setErr(tr.server(x.message)); }
  }
  // while a code is shown, the page looks every few seconds whether it was used
  useEffect(() => {
    if (!code) return undefined;
    const t = setInterval(() => {
      fetch("/api/account").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.account && j.account.discord) { setCode(""); onChange(); } }).catch(() => { /* offline */ });
    }, 4000);
    return () => clearInterval(t);
  }, [code, onChange]);
  const command = `/lier ${code}`;
  return (
    <section className="acctbox acctdiscord">
      <h2>{tr("Discord")}</h2>
      {discord ? (
        <>
          <p>✅ {tr("Linked to {name} on Discord.", { name: discord.name })}</p>
          <p className="hint">{tr("Your predictions made with the bot count for this account. If your roles on the server open the editor, this account opens it too.")}</p>
          <button type="button" className="btn" onClick={async () => { if (await askConfirm(tr("Unlink your Discord account?"), { danger: true })) ask("discord-unlink"); }}>{tr("Unlink Discord")}</button>
        </>
      ) : code ? (
        <>
          <p>{tr("On the server, type this command (valid 15 minutes):")}</p>
          <p className="acctcode"><code>{command}</code> <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(command).then(() => setCopied(true), () => {})}>{copied ? tr("Copied") : tr("Copy")}</button></p>
          <p className="hint">{tr("This page updates by itself once it is done. Never give this code to someone else.")}</p>
        </>
      ) : (
        <>
          <p className="hint">{tr("Link your Discord account: your predictions made with the bot count for this account, and the roles that open the editor give you access when you are signed in here.")}</p>
          {oauth ? (
            <>
              <form method="post" action="/api/discord-link" className="acctoauth">
                <button type="submit" className="btn pri discordbtn">{tr("Link with Discord")}</button>
              </form>
              <p className="hint">{tr("Discord asks you to confirm, then brings you back here: the site only gets your Discord name and id.")} <button type="button" className="linkbtn" onClick={() => ask("discord-code")}>{tr("Or use a code with /lier")}</button></p>
            </>
          ) : <button type="button" className="btn pri" onClick={() => ask("discord-code")}>{tr("Link my Discord")}</button>}
        </>
      )}
      {result && <p className={result[0] ? "okmsg" : "err"} role="status">{tr(result[1])}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

function Inside({ name, onOut }) {
  const tr = useT();
  const [pw, setPw] = useState({ password: "", next: "" });
  const [note, setNote] = useState({ ok: true, text: "" });
  const [del, setDel] = useState("");
  const [delErr, setDelErr] = useState("");
  const [role, setRole] = useState("");
  const [level, setLevel] = useState("");
  const [discord, setDiscord] = useState(undefined);
  const [oauth, setOauth] = useState(false);
  const reload = useCallback(() => {
    fetch("/api/account").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.account) { setRole(j.account.role || ""); setLevel(j.account.level || ""); setDiscord(j.account.discord || null); setOauth(!!j.account.discordOauth); } }).catch(() => { /* offline */ });
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const say = (ok, text) => setNote({ ok, text });
  async function logout() {
    await post({ action: "logout" }).catch(() => { /* the mark goes anyway */ });
    forgetAccount();
    onOut();
  }
  async function change(e) {
    e.preventDefault();
    try {
      const j = await post({ action: "password", ...pw });
      say(true, tr.server(j.message));
      setPw({ password: "", next: "" });
    } catch (x) {
      say(false, tr.server(x.message));
    }
  }
  async function remove(e) {
    e.preventDefault();
    setDelErr("");
    try {
      await post({ action: "delete", password: del });
      forgetAccount();
      onOut();
    } catch (x) {
      setDelErr(tr.server(x.message));
    }
  }
  return (
    <>
      <section className="acctbox">
        <h2>{tr("Hello {name}", { name })}</h2>
        <p>{tr("On every device where you sign in, you find:")}</p>
        <ul>
          <li>{tr("your favorite teams")}</li>
          <li>{tr("your predictions")}</li>
          <li>{tr("your language, theme and countdown choice")}</li>
          <li>{tr("your team colors for the site")}</li>
        </ul>
        <p className="hint">{tr("Match alerts are turned on device by device, since each one asks for its own permission. They follow your favorite teams.")}</p>
        <div className="row">
          {(role || level) && <a className="btn pri" href={(level || role) === "moderator" ? "/admin/bot" : "/admin"} target="_blank" rel="noopener">{tr("Open the editor")}</a>}
          <button type="button" className="btn" onClick={logout}>{tr("Log out")}</button>
        </div>
      </section>
      {discord !== undefined && <DiscordPanel discord={discord} oauth={oauth} onChange={reload} />}
      {role === "owner" && <EditorAccessPanel />}
      <section className="acctbox">
        <h2>{tr("Change my password")}</h2>
        <form onSubmit={change} className="acctform">
          <label className="f">{tr("Current password")}<input type="password" autoComplete="current-password" required value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></label>
          <label className="f">{tr("New password")}<input type="password" autoComplete="new-password" required minLength={8} maxLength={200} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label>
          <p className="hint">{tr("Your other devices will be signed out.")}</p>
          {note.text && <p className={note.ok ? "hint" : "err"} role="status">{note.text}</p>}
          <button className="btn" type="submit">{tr("Change my password")}</button>
        </form>
      </section>
      <section className="acctbox">
        <details>
          <summary><b>{tr("Delete my account")}</b></summary>
          <p className="hint">{tr("Your account, favorite teams kept on the site and predictions are removed for good.")}</p>
          <form onSubmit={remove} className="acctform">
            <label className="f">{tr("Current password")}<input type="password" autoComplete="current-password" required value={del} onChange={(e) => setDel(e.target.value)} /></label>
            {delErr && <p className="err" role="alert">{delErr}</p>}
            <button className="btn danger" type="submit">{tr("Delete my account")}</button>
          </form>
        </details>
      </section>
    </>
  );
}

function View() {
  const tr = useT();
  const [name, setName] = useState(null); // known once in the browser
  useEffect(() => {
    setName(accountName());
    const sync = () => setName(accountName());
    window.addEventListener("vct-account", sync);
    return () => window.removeEventListener("vct-account", sync);
  }, []);
  return (
    <div className="wrap acct">
      <div className="topbar">
        <h1 className="brandh"><a className="homelink" href="/" title={tr("Home")}><EmeaMark /></a><span>{tr("My account")}</span></h1>
        <SearchBar />
        <div className="prefs"><ThemeSwitch /><LangSwitch /></div>
      </div>
      <SiteNav />
      {name === null ? null : name ? <Inside name={name} onOut={() => setName("")} /> : (
        <>
          <p className="note">{tr("An account is optional. It lets you find your favorite teams, predictions and settings on all your devices.")}</p>
          <Door onIn={setName} />
        </>
      )}
    </div>
  );
}

export default function AccountPage({ lang }) {
  return <LangProvider lang={lang}><View /></LangProvider>;
}
