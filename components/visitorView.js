"use client";
// An editor who looks at the site as a visitor sees it: a cookie of this browser, read by lib/session.js (visitorView).
import { VISITOR_VIEW } from "../lib/visitorview.js";

export const visitorViewOn = () => typeof document !== "undefined" && new RegExp(`(?:^|;\\s*)${VISITOR_VIEW}=1`).test(document.cookie);

/** Starts the visitor's view on the site's home page, or ends it on the page being looked at. */
export function setVisitorView(on) {
  document.cookie = on ? `${VISITOR_VIEW}=1; path=/; max-age=86400; samesite=lax` : `${VISITOR_VIEW}=; path=/; max-age=0; samesite=lax`;
  if (on) window.location.assign("/"); else window.location.reload();
}
