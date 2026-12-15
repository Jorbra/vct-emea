"use client";
import { useEffect, useRef, useState } from "react";
import { pushAccount } from "./account.js";
import { lookChosen } from "./look.js";
import { applyTheme, currentTheme } from "../lib/theme.js";
import { useT } from "./lang.jsx";
import { BGFX_KEY, DENSITY_KEY, FONT_KEY, PALETTE_KEY, SIZE_KEY } from "../lib/headscripts.js";
import { PALETTES } from "../lib/palettes.js";

const Sun = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const Moon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);

// half light, half dark: follows the device
const Auto = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
  </svg>
);

// the animated backgrounds (globals.css, html[data-bgfx]): [key, name]
const BGFX = [["", "Plain"], ["aurore", "Aurora"], ["grille", "Grid"], ["particules", "Particles"], ["vagues", "Waves"]];

// the display settings (globals.css, html[data-font] / [data-textsize] / [data-density]): [attribute, key kept, label, choices]
const DISPLAY = [
  ["font", FONT_KEY, "Font", [["", "Site"], ["arrondie", "Rounded"], ["moderne", "Modern"], ["esport", "Esport"]]],
  ["textsize", SIZE_KEY, "Text size", [["petit", "Small"], ["", "Normal"], ["grand", "Large"], ["tresgrand", "Very large"]]],
  ["density", DENSITY_KEY, "Density", [["", "Comfortable"], ["compact", "Compact"]]],
];

const MODES = [["auto", "Auto", Auto], ["light", "Light", Sun], ["dark", "Dark", Moon]];

/**
 * A change of colours seen as a circle that opens from the button pressed (where the browser can, and the visitor
 * did not ask for less motion); otherwise the change is made at once.
 */
function circle(from, change) {
  const d = document.documentElement;
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { change(); return; }
  const r = from && from.getBoundingClientRect();
  d.style.setProperty("--vtx", r ? `${r.left + r.width / 2}px` : "50%");
  d.style.setProperty("--vty", r ? `${r.top + r.height / 2}px` : "0px");
  d.classList.add("vt-theme");
  const t = document.startViewTransition(change);
  t.finished.finally(() => d.classList.remove("vt-theme"));
}

/** The theme: Auto (the phone or computer decides), Light or Dark. A small menu of three choices, kept on this device. */
export function ThemeSwitch() {
  const tr = useT();
  const [mode, setMode] = useState("auto"); // known only in the browser
  const [open, setOpen] = useState(false);
  const [pal, setPal] = useState("");
  const [fx, setFx] = useState("");
  const [disp, setDisp] = useState({});
  const box = useRef(null);

  useEffect(() => {
    const sync = () => { setMode(currentTheme()); setPal(document.documentElement.dataset.palette || ""); setFx(document.documentElement.dataset.bgfx || ""); setDisp({ ...document.documentElement.dataset }); };
    sync();
    window.addEventListener("vct-theme", sync);
    return () => window.removeEventListener("vct-theme", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    setDisp({ ...document.documentElement.dataset }); // a setting changed elsewhere (the compact switch of a page)
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    const first = box.current && box.current.querySelector('[aria-checked="true"]');
    if (first) first.focus();
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  const pick = (m) => {
    circle(box.current && box.current.querySelector(".themesw"), () => setMode(applyTheme(m)));
    pushAccount({ prefs: { theme: m } });
    setOpen(false);
  };

  const pickPal = (k, ev) => circle(ev && ev.currentTarget, () => applyPal(k));
  const applyPal = (k) => {
    const d = document.documentElement;
    setPal(k);
    if (k) d.dataset.palette = k; else delete d.dataset.palette;
    // the colour of the palette, not an accent chosen before
    delete d.dataset.accent;
    try { if (k) localStorage.setItem(PALETTE_KEY, k); else localStorage.removeItem(PALETTE_KEY); localStorage.removeItem("vct-accent"); } catch { /* private mode */ }
    lookChosen("colours");
  };

  const pickFx = (k) => {
    const d = document.documentElement;
    setFx(k);
    if (k) d.dataset.bgfx = k; else delete d.dataset.bgfx;
    try { if (k) localStorage.setItem(BGFX_KEY, k); else localStorage.removeItem(BGFX_KEY); } catch { /* private mode */ }
    lookChosen("bgfx");
  };

  const pickDisp = (attr, key, k) => {
    const d = document.documentElement;
    if (k) d.dataset[attr] = k; else delete d.dataset[attr];
    setDisp({ ...d.dataset });
    try { if (k) localStorage.setItem(key, k); else localStorage.removeItem(key); } catch { /* private mode */ }
    lookChosen(attr);
  };

  const [, name, Icon] = MODES.find((x) => x[0] === mode) || MODES[0];
  const label = `${tr("Theme")} : ${tr(name)}`;
  return (
    <div className="themewrap" ref={box}>
      <button type="button" className="themesw" onClick={() => setOpen((o) => !o)} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open}>
        <Icon />
      </button>
      {open && (
        <div className="thememenu" role="menu" aria-label={tr("Theme")}>
          {MODES.map(([m, n, I]) => (
            <button key={m} type="button" role="menuitemradio" aria-checked={mode === m} className={mode === m ? "on" : ""} onClick={() => pick(m)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                e.preventDefault();
                const all = [...e.currentTarget.parentNode.querySelectorAll("button")];
                const i = all.indexOf(e.currentTarget) + (e.key === "ArrowDown" ? 1 : -1);
                all[(i + all.length) % all.length].focus();
              }}>
              <I /><span>{tr(n)}</span>{m === "auto" && <small>{tr("like the device")}</small>}
            </button>
          ))}
          <div className="palettes" role="group" aria-label={tr("Colours")}>
            <small>{tr("Colours")}</small>
            <div>
              {PALETTES.map(([k, n, bg, ac]) => (
                <button key={k || "slate"} type="button" role="menuitemradio" aria-checked={pal === k} aria-label={tr(n)} title={tr(n)} className={"paldot" + (pal === k ? " on" : "")}
                  style={{ background: `linear-gradient(135deg, ${bg} 0 55%, ${ac} 55%)` }} onClick={(e) => pickPal(k, e)} />
              ))}
            </div>
          </div>
          <div className="palettes bgfxs" role="group" aria-label={tr("Animated background")}>
            <small>{tr("Animated background")}</small>
            <div>
              {BGFX.map(([k, n]) => (
                <button key={k || "plain"} type="button" role="menuitemradio" aria-checked={fx === k} className={"fxchip" + (fx === k ? " on" : "")} onClick={() => pickFx(k)}>{tr(n)}</button>
              ))}
            </div>
          </div>
          {DISPLAY.map(([attr, key, title, choices]) => (
            <div key={attr} className="palettes bgfxs" role="group" aria-label={tr(title)}>
              <small>{tr(title)}</small>
              <div>
                {choices.map(([k, n]) => {
                  const on = (disp[attr] || "") === k;
                  return <button key={k || "base"} type="button" role="menuitemradio" aria-checked={on} className={"fxchip" + (on ? " on" : "") + (attr === "font" && k ? " ff-" + k : "")} onClick={() => pickDisp(attr, key, k)}>{tr(n)}</button>;
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
