"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, WITH_PAGE } from "../lib/i18n.js";
import { applyTheme } from "../lib/theme.js";
import { accountName, applyAccount, forgetAccount, pushAccount } from "./account.js";
import { followLook, lookFollows } from "./look.js";
import { readTheme } from "./visual.jsx";

const read = (name) => (document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`)) || [])[1] || "";
const put = (name, value) => { document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`; };

/** On every page, for a signed-in visitor: this device follows the account (favorites, predictions, language, theme and the rest of the look). */
export default function AccountSync() {
  const router = useRouter();
  useEffect(() => {
    let last = 0;
    const follow = (back = false) => {
      if (!accountName()) return;
      last = Date.now();
      fetch("/api/account").then((r) => (r.ok ? r.json() : null)).then((j) => {
        if (!j) return; // offline or a passing error: stay as we are
        if (!j.account) { forgetAccount(); return; } // ended elsewhere (new password, deleted)
        const prefs = j.account.prefs || {};
        if (lookFollows()) {
          // chosen on this device before the account kept it: the account takes it, where it has none
          const had = { ...(!prefs.theme && read("theme") ? { theme: read("theme") } : {}), ...(!("teamTheme" in prefs) && readTheme() ? { teamTheme: readTheme() } : {}) };
          if (Object.keys(had).length) pushAccount({ prefs: had });
        }
        applyAccount(j.account);
        followLook(j.account);
        const { lang, theme } = prefs;
        if (theme && document.documentElement.dataset.themeMode !== theme) applyTheme(theme);
        if (!back && lang && read(LANG_COOKIE) !== lang) {
          put(LANG_COOKIE, lang);
          if (WITH_PAGE.includes(lang)) window.location.reload(); else router.refresh();
        }
      }).catch(() => { /* offline */ });
    };
    follow();
    // a page left open (a phone's tab, an installed site) takes what was chosen elsewhere when the visitor comes back to it
    const seen = () => { if (!document.hidden && lookFollows() && Date.now() - last >= 10000) follow(true); };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [router]);
  return null;
}
