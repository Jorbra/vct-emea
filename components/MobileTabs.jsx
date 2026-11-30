"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "./lang.jsx";
import { useLiveCount } from "./visual.jsx";
import { MORE_GROUPS, filterPages, pushRecent, readRecent } from "../lib/morepages.js";

// is a new thing shown to this visitor (lib/apercu.js, html data-ft set by app/layout.js)
const ftOn = (name) => String(document.documentElement.dataset.ft || "").split(/\s+/).includes(name);

// the pages under "More" (lib/morepages.js, where they are also grouped)
const MORE = MORE_GROUPS.flatMap(([, list]) => list);

// the bar's icons: line drawings, thicker and filled when the tab is the page shown
const I = {
  home: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  live: <><circle cx="12" cy="12" r="2.6" className="mtfill" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /><rect x="7.5" y="13" width="3" height="3" rx=".6" className="mtfill" /></>,
  predict: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.2" /><circle cx="12" cy="12" r="1.3" className="mtfill" /></>,
  more: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
};
const Icon = ({ k }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[k]}</svg>;

// the bar's tabs in order: going to a tab further right slides the page to the left, and the other way (globals.css, html[data-vt])
const ORDER = ["/", "/live", "/calendar", "/predictions"];
export const VT_KEY = "vct-vt";

/** The "More" panel put in order (preview "plus2"): a search, the last pages opened, then the pages in four groups. */
function MorePanel({ tr, is, onClose }) {
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState([]);
  const drag = useRef(null);
  const nav = useRef(null);
  useEffect(() => setRecent(readRecent()), []);
  const byHref = Object.fromEntries(MORE_GROUPS.flatMap(([, l]) => l).map((p) => [p[0], p]));
  const found = q.trim() ? filterPages(MORE_GROUPS, q, tr) : null;
  let i = 0;
  const link = ([href, label, icon]) => <a key={href} href={href} style={{ "--i": i++ }} aria-current={is(href) ? "page" : undefined}><span aria-hidden="true">{icon}</span>{tr(label)}</a>;
  // pulled down by its handle: the panel follows the finger, and closes past 90 px
  const down = (e) => { drag.current = { y: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (!drag.current || !nav.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    nav.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const up = () => {
    if (!drag.current) return;
    const far = drag.current.dy > 90;
    drag.current = null;
    if (far) onClose(); else if (nav.current) nav.current.style.transform = "";
  };
  return (
    <nav ref={nav} className="mtgrid mtp2" onClick={(e) => e.stopPropagation()}>
      <div className="mtp2grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true"><i /></div>
      <label className="mtp2search">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Find a page")} aria-label={tr("Find a page")} enterKeyHint="go"
          onKeyDown={(e) => { if (e.key === "Enter" && found && found[0]) window.location.href = found[0][0]; }} />
      </label>
      {found ? (
        found.length ? <div className="mtp2list">{found.map(link)}</div> : <p className="mtp2none">{tr("No page with this name.")}</p>
      ) : (
        <>
          {recent.length > 0 && (
            <section>
              <h3>{tr("Recently opened")}</h3>
              <div className="mtp2recent">{recent.map((h) => byHref[h]).filter(Boolean).map(([href, label, icon]) => <a key={href} href={href} aria-current={is(href) ? "page" : undefined}><span aria-hidden="true">{icon}</span>{tr(label)}</a>)}</div>
            </section>
          )}
          {MORE_GROUPS.map(([title, list]) => (
            <section key={title}>
              <h3>{tr(title)}</h3>
              <div className="mtp2list">{list.map(link)}</div>
            </section>
          ))}
        </>
      )}
    </nav>
  );
}

/** On phones: the main pages in a bar at the bottom of the screen, the live count in red, the rest under "More". */
export default function MobileTabs() {
  const tr = useT();
  const path = usePathname() || "/";
  const live = useLiveCount();
  const [more, setMore] = useState(false);
  const [p2, setP2] = useState(false);
  useEffect(() => setMore(false), [path]);
  // the pages of the panel opened on this device, for its "Recently opened" row
  useEffect(() => { pushRecent(path); }, [path]);
  // the panel open: Escape or the phone's back button closes it (a step in the history, taken back when it closes)
  useEffect(() => {
    if (!more || !p2) return undefined;
    let popped = false;
    history.pushState({ ...(history.state || {}), mtmore: 1 }, "");
    const onPop = () => { popped = true; setMore(false); };
    const onKey = (e) => { if (e.key === "Escape") setMore(false); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    document.documentElement.classList.add("mtlock");
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("mtlock");
      if (!popped && history.state && history.state.mtmore) history.back();
    };
  }, [more, p2]);
  if (path.startsWith("/admin") || path.startsWith("/overlay")) return null;
  const is = (href) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const slide = (href) => {
    const from = ORDER.findIndex((h) => is(h));
    const to = ORDER.indexOf(href);
    if (from < 0 || to < 0 || from === to) return;
    const dir = to > from ? "droite" : "gauche";
    document.documentElement.dataset.vt = dir;
    try { sessionStorage.setItem(VT_KEY, dir); } catch { /* private mode: a plain fade */ }
  };
  const tab = (href, icon, label, extra = null) => (
    <a href={href} onClick={() => slide(href)} className={"mtab" + (is(href) ? " on" : "")} aria-current={is(href) ? "page" : undefined}>
      <span className="mticon"><Icon k={icon} />{extra}</span><span className="mtlabel">{label}</span>
    </a>
  );
  return (
    <>
      {more && (
        <div className="mtmore" role="dialog" aria-label={tr("More")} onClick={() => setMore(false)}>
          {p2 ? <MorePanel tr={tr} is={is} onClose={() => setMore(false)} /> : <nav className="mtgrid" onClick={(e) => e.stopPropagation()}>{MORE.map(([href, label, icon], i) => <a key={href} href={href} style={{ "--i": i }} aria-current={is(href) ? "page" : undefined}><span aria-hidden="true">{icon}</span>{tr(label)}</a>)}</nav>}
        </div>
      )}
      <nav className={"mtabs" + (live > 0 ? " haslive" : "")} aria-label={tr("Navigation")}>
        {tab("/", "home", tr("Home"))}
        {tab("/live", "live", tr("Live"), live > 0 ? <b className="mtbadge" aria-label={tr("{n} live", { n: live })}>{live}</b> : null)}
        {tab("/calendar", "calendar", tr("Calendar"))}
        {tab("/predictions", "predict", tr("Predictions"))}
        <button type="button" className={"mtab" + (more ? " on" : "")} aria-expanded={more} onClick={() => { setP2(ftOn("plus2")); setMore(!more); }}><span className="mticon"><Icon k={more ? "close" : "more"} /></span><span className="mtlabel">{tr("More")}</span></button>
      </nav>
    </>
  );
}
