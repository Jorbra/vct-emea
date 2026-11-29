// Tells the world about matches: Discord, and the alerts of those who asked for them. Each announcement leaves once, whoever calls.
import { getDb, getState } from "./db.js";
import { announceOnce } from "./discord.js";
import { takeTurn } from "./lpstore.js";
import { digestNow, pushNow } from "./push.js";
import { noteProblem, noteWorked } from "./health.js";

export async function announceNow() {
  try {
    await announceOnce(() => getState(getDb()), getDb);
    await pushNow(getDb(), getState(getDb()));
    await digestNow(getDb(), getState(getDb()));
  } catch (e) {
    console.log(`[notify] ${e.message}`);
    noteProblem("notify", e.message);
  }
}

/**
 * The regular work, also started by visits, so that it does not depend on an outside scheduler alone: Toornament, then the alerts.
 * A server looks at most every 20 seconds, so that most visits cost nothing.
 */
/**
 * Takes the turn for some work shared by every server of the site: true for one of them at most every `gap` ms.
 * (Each server keeping its own clock was not enough: the host runs several at once, and each page view started the work again.)
 */
export function claimTurn(db, key, gap, now = Date.now()) {
  try {
    const row = db.prepare("SELECT value FROM kv WHERE key = ?").get(key);
    if (row && now - Number(row.value) < gap) return false;
    const r = db.prepare("INSERT INTO kv (\"key\", value) VALUES (?, ?) ON CONFLICT (\"key\") DO UPDATE SET value = excluded.value WHERE CAST(kv.value AS INTEGER) <= ?").run(key, String(now), now - gap);
    return r && typeof r.changes === "number" ? r.changes > 0 : true;
  } catch {
    return false;
  }
}

export const REGULAR_GAP = 120000;

export async function regularWork(now = Date.now()) {
  if (now - (globalThis.__regularAt || 0) < 20000) return;
  globalThis.__regularAt = now;
  // a followed team that starts: every minute, apart from the rest, which comes every 2 minutes only
  await startsIfDue(now);
  // vlr.gg: its own round every minute while matches are being played (every 2 minutes otherwise), beside the rest, so
  // that the live scores never wait for Toornament
  // in the scheduled task, vlr.gg runs in a process of its own (scripts/tick-vlr-work.mjs): not here as well
  const vlr = Promise.all([process.env.VLR_APART === "1" ? null : vlrSoon(now), botTimersSoon(now)]);
  if (!claimTurn(getDb(), "turn:regular", REGULAR_GAP, now)) { await vlr; return; }
  try {
    const { syncIfDue } = await import("./toornament.js");
    const changed = await syncIfDue(now);
    if (changed) { const { dropStateCache } = await import("./db.js"); dropStateCache(); }
    // the scores an editor scheduled (a VOD shown later, for example)
    const { applyDueScores } = await import("./r8apply.js");
    if (applyDueScores(getDb(), now)) { const { dropStateCache } = await import("./db.js"); dropStateCache(); }
    await announceIfDue();
    const { lftIfDue } = await import("./lft.js");
    await lftIfDue(now);
    // the agents and their abilities (valorant-api.com), read again once a day
    const { agentKitIfDue } = await import("./agentkit.js");
    await agentKitIfDue(now);
    // for the health table, at most every 5 minutes; and the editors told of a problem
    if (now - (globalThis.__regularNoted || 0) > 300000) {
      globalThis.__regularNoted = now;
      noteWorked("regular");
      const { healthReport } = await import("./health.js");
      const { healthProblems } = await import("./social.js");
      const { healthPushNow } = await import("./push.js");
      await healthPushNow(getDb(), healthProblems(healthReport(getDb(), now), now));
    }
  } catch (e) {
    console.log(`[regular] ${e.message}`);
    noteProblem("regular", e.message);
  }
  await vlr;
}

/** The Discord bot's timed work (polls and giveaways that end, reminders, idle tickets: lib/botmod2.js), once a minute. Never throws. */
async function botTimersSoon(now) {
  try {
    const { botReady } = await import("./botapi.js");
    if (!botReady() || !claimTurn(getDb(), "turn:bottimers", 50000, now)) return;
    const db = getDb();
    const has = db.prepare("SELECT (SELECT COUNT(*) FROM bot_polls WHERE closed = '') + (SELECT COUNT(*) FROM bot_giveaways WHERE closed = '') + (SELECT COUNT(*) FROM bot_memos WHERE sent = '') + (SELECT COUNT(*) FROM bot_tickets WHERE closed = '') + (SELECT COUNT(*) FROM bot_sanctions WHERE kind = 'tempban' AND done = '' AND until <> '') AS n").get().n;
    // the events the bot handled more than a day ago: no longer needed to tell twice apart
    db.prepare("DELETE FROM bot_sent WHERE key LIKE 'gw:%' AND at < ?").run(new Date(now - 86400000).toISOString());
    if (!has) return;
    const { discord, postFile } = await import("./botapi.js");
    const { botServer } = await import("./botserver.js");
    const { botTimers } = await import("./botmod2.js");
    const { closeTicket } = await import("./botmod.js");
    const { botSettings } = await import("./botstore.js");
    const server = botServer(db);
    await botTimers({ db, discord, server, now, closeTicket: (o) => closeTicket({ ...o, lang: botSettings(db).lang, server, postFile }) });
  } catch (e) {
    console.log(`[bot-timers] ${e.message}`);
  }
}

/** vlr.gg's round (lib/vlrmatch.js), which never throws. */
async function vlrSoon(now) {
  try {
    const { vlrMatchesIfDue } = await import("./vlrmatch.js");
    await vlrMatchesIfDue(now);
  } catch (e) {
    console.log(`[vlr-match] ${e.message}`);
  }
}

/** For regular calls: at most once every 30 seconds. */
export async function announceIfDue() {
  if (takeTurn("notify")) await announceNow();
}

/** The alerts of the matches that start now, at most once a minute for the whole site. Never throws. */
export async function startsIfDue(now = Date.now()) {
  try {
    if (!claimTurn(getDb(), "turn:start", 50000, now)) return;
    const { startPushNow } = await import("./startpush.js");
    await startPushNow(getDb(), now);
  } catch (e) {
    console.log(`[start] ${e.message}`);
    noteProblem("start", e.message);
  }
}
