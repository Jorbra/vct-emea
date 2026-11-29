"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "./lang.jsx";
import { useLiveCount } from "./visual.jsx";

const MORE = [
  ["/ce-soir", "Tonight", "📺"], ["/jour", "Day recap", "📋"], ["/moi", "My week", "🗓️"], ["/jeux", "Games of the day", "🎮"], ["/fantasy", "Fantasy", "⭐"], ["/quiz", "Quiz", "❓"],
  ["/tierlist", "Tier list", "🔠"], ["/simulateur", "Qualification simulator", "🎲"], ["/puissance", "Power ranking", "⚡"], ["/stats", "Stats", "📊"], ["/agent", "Agents", "🦸"], ["/map", "Maps", "🗺️"], ["/rivalites", "Rivalries", "⚔️"],
  ["/saison", "The season's feed", "🗞️"], ["/palmares", "Hall of fame", "🏆"], ["/equipes", "Compare teams", "⚖️"], ["/compare", "Compare players", "👥"], ["/pays", "Countries", "🌍"], ["/transfers", "Transfers", "🔁"],
  ["/lft", "LFT", "🔎"], ["/news", "News", "📰"], ["/format", "How the events work", "📘"], ["/lexique", "Glossary", "📖"], ["/archives", "Archives of past seasons", "🗄️"], ["/compte", "My account", "⚙️"], ["/about", "About", "ℹ️"],
];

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

/** On phones: the main pages in a bar at the bottom of the screen, the live count in red, the rest under "More". */
export default function MobileTabs() {
  const tr = useT();
  const path = usePathname() || "/";
  const live = useLiveCount();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [path]);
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
          <nav className="mtgrid" onClick={(e) => e.stopPropagation()}>{MORE.map(([href, label, icon], i) => <a key={href} href={href} style={{ "--i": i }} aria-current={is(href) ? "page" : undefined}><span aria-hidden="true">{icon}</span>{tr(label)}</a>)}</nav>
        </div>
      )}
      <nav className={"mtabs" + (live > 0 ? " haslive" : "")} aria-label={tr("Navigation")}>
        {tab("/", "home", tr("Home"))}
        {tab("/live", "live", tr("Live"), live > 0 ? <b className="mtbadge" aria-label={tr("{n} live", { n: live })}>{live}</b> : null)}
        {tab("/calendar", "calendar", tr("Calendar"))}
        {tab("/predictions", "predict", tr("Predictions"))}
        <button type="button" className={"mtab" + (more ? " on" : "")} aria-expanded={more} onClick={() => setMore(!more)}><span className="mticon"><Icon k={more ? "close" : "more"} /></span><span className="mtlabel">{tr("More")}</span></button>
      </nav>
    </>
  );
}
