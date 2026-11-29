"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// the blocks that arrive gently as they come on screen (globals.css, .rv / .rv-in)
const SEL = ".wrap > section, .evcard, .mcard, .livecard, .informcard, .recapteam, .recordbox, .rcard, .bt, .reccol, .rlcol";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The page's motion: a new page slides in after a click on a link, and the blocks further down fade in as they come on
 * screen. Those already on screen are left alone (no flash), nothing is hidden without this script, nothing moves for a
 * visitor who asked for less motion.
 */
export default function Ambiance() {
  const path = usePathname();
  const first = useRef(true);

  // a new page: it slides in
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = document.getElementById("content");
    if (!el || calm()) return;
    el.classList.remove("pg-in");
    void el.offsetWidth; // starts again from the beginning
    el.classList.add("pg-in");
  }, [path]);

  // the blocks below the fold, page after page (and those a page adds later, a list loaded after it)
  useEffect(() => {
    if (calm() || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        e.target.classList.add("rv-in");
      }
    }, { rootMargin: "0px 0px -40px 0px" });
    let t = 0;
    const scan = () => {
      t = 0;
      const h = window.innerHeight;
      document.querySelectorAll(SEL).forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = "1";
        if (el.getBoundingClientRect().top < h) return; // already on screen: shown as it is
        el.classList.add("rv");
        io.observe(el);
      });
    };
    const later = () => { if (!t) t = window.setTimeout(scan, 120); };
    scan();
    const mo = new MutationObserver(later);
    mo.observe(document.getElementById("content") || document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); window.clearTimeout(t); };
  }, []);

  return null;
}
