"use client";
// /widget: how to put the site on the iPhone's home screen with Scriptable, the script ready to copy, and what the widget
// shows right now.
import { useState } from "react";
import { LangProvider, LangSwitch, useT } from "./lang.jsx";
import { ThemeSwitch } from "./theme.jsx";
import { EmeaMark } from "./Brand.jsx";
import SearchBar from "./SearchBar.jsx";
import SiteNav from "./SiteNav.jsx";

/** The widget as the phone draws it (the card of the shared Scriptable script), from the same data. */
function Mock({ data, size }) {
  const tr = useT();
  const c = data.carte || { grand: "VCT EMEA" };
  const small = size === "small";
  const logos = (c.logos || []).filter(Boolean);
  const bg = c.couleurs || ["#5c1320", "#140508"];
  return (
    <figure className={"wdmock " + size} style={{ background: `linear-gradient(135deg, ${bg[0]}, ${bg[1]})` }}>
      {logos.length > 0 && (
        <div className="wdmark" aria-hidden="true">
          {c.logos[0] && <img src={c.logos[0]} alt="" className="l" />}
          {c.logos[1] && <img src={c.logos[1]} alt="" className="r" />}
        </div>
      )}
      <div className="wdtop">
        <div><b>{c.surtitre || "VCT EMEA"}</b>{c.sous && !small && <small>{c.sous}</small>}</div>
        {c.statut && <em>{c.statutLive && <i>● </i>}{c.statut}</em>}
      </div>
      <div className="wdbig">
        {!small && c.logos && c.logos[0] && <img src={c.logos[0]} alt="" />}
        <strong>{c.grand}</strong>
        {!small && c.logos && c.logos[1] && <img src={c.logos[1]} alt="" />}
      </div>
      <div className="wdval">
        {c.detail && <span>{c.detail}</span>}
        {c.valeur && <strong>{c.valeur}</strong>}
      </div>
      <div className="wdbot">
        {small ? <span>{data.maj ? new Date(data.maj).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }) : ""}</span> : <>
          <span>{c.basGauche}</span>
          {c.basDroite && <span className="r">{c.basDroite.label} <b>{c.basDroite.valeur}</b></span>}
        </>}
      </div>
      <figcaption>{small ? tr("Small") : tr("Medium")}</figcaption>
    </figure>
  );
}

function Widget({ data, script }) {
  const tr = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(script); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  };
  return (
    <div className="wrap teampage wdpage">
      <div className="topbar">
        <h1 className="brandh"><a className="homelink" href="/" title={tr("Home")}><EmeaMark /></a><span>{tr("Home screen widget")}</span></h1>
        <SearchBar />
        <div className="prefs"><ThemeSwitch /><LangSwitch /></div>
      </div>
      <SiteNav />
      <p className="lead">{tr("The next match, the live score and the latest result, on your iPhone's home screen. A website cannot add a widget by itself: it goes through Scriptable, a free app.")}</p>
      <section>
        <h2>{tr("What it shows now")}</h2>
        <div className="wdmocks"><Mock data={data} size="small" /><Mock data={data} size="medium" /></div>
        <p className="hint">{tr("Refreshed about every 15 minutes (iOS decides the exact moment). A tap opens the match on the site.")}</p>
      </section>
      <section>
        <h2>{tr("Install it on iPhone")}</h2>
        <ol className="wdsteps">
          <li>{tr("Install Scriptable from the App Store (free).")} <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noopener noreferrer">App Store ↗</a></li>
          <li>{tr("Copy the script below with the button.")}</li>
          <li>{tr("Open Scriptable, tap + at the top right, paste the script, then name it \"VCT EMEA\" (tap the title at the top).")}</li>
          <li>{tr("Tap ▶ to try it: the widget shows up.")}</li>
          <li>{tr("Go back to the home screen, press and hold an empty spot, tap + (or Edit then Add a widget) and choose Scriptable, small, medium or large size.")}</li>
          <li>{tr("Press and hold the new widget, Edit widget, and choose the \"VCT EMEA\" script. Leave \"When interacting\" on \"Open URL\".")}</li>
        </ol>
      </section>
      <section>
        <div className="wdcodehead">
          <h2>{tr("The script")}</h2>
          <button type="button" className="btn pri" onClick={copy}>{copied ? tr("Copied ✓") : tr("Copy the script")}</button>
        </div>
        <pre className="wdcode"><code>{script}</code></pre>
        <p className="hint">{tr("The data comes from {url}: public, no account needed.", { url: "/api/widget" })}</p>
      </section>
    </div>
  );
}

export default function WidgetPage({ lang, data, script }) {
  return <LangProvider lang={lang}><Widget data={data} script={script} /></LangProvider>;
}
