"use client";

import { useEffect, useRef, useState } from "react";

// A tag can be up to 7 letters (used for the logo file name); the small badge only has room for 3.
export const DEFAULT_LOGO = "/brand/default-team.png";
// The site's own logo files go through Next's image resizer (lib/maj40.js crestSrc); any other address is shown as it is.
import { OWN_LOGO as OWN, crestSrc } from "../lib/maj40.js";
export { crestSrc };

// a colour of its own for each team name, always the same (preview "visuel3")
const hueOf = (name) => { let h = 0; for (const c of String(name || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initialsOf = (t) => (t && t.name && (t.tag || t.name.slice(0, 2).toUpperCase()).slice(0, 3)) || "?";

export function Crest({ team }) {
  const logo = team && team.name ? team.logo : "";
  const [broken, setBroken] = useState(false);
  // the resized copy failed: the file itself, then the default logo
  const [plain, setPlain] = useState(false);
  const fail = () => { if (!plain && OWN.test(String(logo || ""))) setPlain(true); else setBroken(true); };
  const ref = useRef(null);
  useEffect(() => { setBroken(false); setPlain(false); }, [logo]);
  // The server-rendered <img> can fail before React is attached, so onError never fires: check once mounted.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) fail();
  }, [logo]);
  if (logo && !broken) {
    return (
      <div className="crest logo">
        <img ref={ref} {...(plain ? { src: logo } : crestSrc(logo))} alt="" loading="lazy" decoding="async" onError={fail} />
      </div>
    );
  }
  if (!team || !team.name) return <div className="crest open">?</div>;
  // No logo (or a broken one): the site's default logo, the team's initials for screen readers
  return (
    <div className="crest logo deflogo" title={team.name}>
      <img src={DEFAULT_LOGO} alt={initialsOf(team)} loading="lazy" decoding="async" />
      {/* preview "visuel3": the initials on a colour of their own instead of the default logo (globals.css) */}
      <span className="crini" aria-hidden="true" style={{ "--ch": hueOf(team.name) }}>{initialsOf(team)}</span>
    </div>
  );
}

/**
 * The logo of the team that won a map, at the start of its chip (13–8 → the first team's). Nothing while the map is being
 * played or level. x: { a, b, done } as the chips have them; a and b: the match's two teams, sides as in x.
 */
export function MapWinner({ x, a, b }) {
  if (!x || x.done === false || x.a == null || x.b == null || x.a === x.b) return null;
  const team = x.a > x.b ? a : b;
  if (!team || !team.name) return null;
  return <span className="mcwin" title={team.name}><Crest team={team} /></span>;
}

/** A map that went to overtime (14–12, 15–13…). */
export const overtime = (x) => !!x && x.a != null && x.b != null && Math.max(x.a, x.b) > 13;

/** The maps each team has won toward the series, as dots under the score (Bo3: two dots each). Shown with the preview "cartes2". */
export function SeriesPips({ bo, a, b, show }) {
  const need = bo > 1 ? Math.ceil(bo / 2) : 0;
  if (!need || !show) return null;
  const row = (won, side) => <span className={"pips " + side}>{Array.from({ length: need }, (_, i) => <i key={i} className={i < (won || 0) ? "on" : ""} />)}</span>;
  return <span className="mmpips" aria-hidden="true">{row(a, "a")}{row(b, "b")}</span>;
}

/**
 * A map's chip: its name, then the first team's logo, the score and the second team's logo ("Corrode [A] 9–13 [B]"). The
 * winner's score stands out once the map is over. x: { map, a, b, done }; a and b: the match's two teams, sides as in x.
 */
export function MapScore({ x, a, b, children }) {
  const over = x && x.done !== false && x.a != null && x.b != null && x.a !== x.b && Math.max(x.a, x.b) >= 13;
  const logo = (t) => (t && t.name ? <span className="mcwin" title={t.name}><Crest team={t} /></span> : null);
  return (
    <>
      {x.map ? <span className="mcmap">{x.map}</span> : null}
      {logo(a)}
      {children || <span className="mcsc"><b className={over && x.a > x.b ? "won" : ""}>{x.a}</b>–<b className={over && x.b > x.a ? "won" : ""}>{x.b}</b></span>}
      {logo(b)}
    </>
  );
}
