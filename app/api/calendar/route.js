import { getDb, getState } from "../../../lib/db.js";
import { allMatches } from "../../../lib/matchlist.js";
import { icsFile, scheduleEvents } from "../../../lib/media.js";
import { teamSlug } from "../../../lib/paths.js";
import { makeT } from "../../../lib/i18n.js";
import { stepHref, stepName, stepOf } from "../../../lib/season27.js";
import { seasonFor } from "../../../lib/season27db.js";

export const dynamic = "force-dynamic";

const REGIONS = { eu: ["q1", "q2", "playoffs"], tr: ["trq1", "trq2", "tr"], mena: ["meq1", "meq2", "naq1", "naq2", "mena"], kickoff: ["kickoff"], gc: ["gc"] };

// GET ?region=eu, ?team=fnatic or ?teams=fnatic,team-liquid (the visitor's teams): the scheduled matches as a calendar to subscribe to (a region, a team, or all of them).
export async function GET(req) {
  const url = new URL(req.url);
  const allowed = REGIONS[url.searchParams.get("region")];
  const team = url.searchParams.get("team");
  const teams = (url.searchParams.get("teams") || "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 30);
  const list = allMatches(getState(getDb())).filter((m) => (!allowed || allowed.includes(m.event)) && (!team || teamSlug(m.a && m.a.name) === team || teamSlug(m.b && m.b.name) === team) && (!teams.length || teams.includes(teamSlug(m.a && m.a.name)) || teams.includes(teamSlug(m.b && m.b.name))));
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  // the matches of the 2027 season's steps, once open to everyone (lib/season27.js): with every region, or the Game Changers' alone
  const region = url.searchParams.get("region");
  const season = !allowed || region === "gc" ? await seasonFor(getDb(), false) : null;
  const inTeams = (m) => { const s = [m.a, m.b].map((t) => teamSlug(t && t.name)); return (!team || s.includes(team)) && (!teams.length || teams.some((t) => s.includes(t))); };
  const steps = (season ? season.matches : []).filter((m) => (!allowed || stepOf(m.step).circuit === "gc") && inTeams(m)).map((m) => ({
    uid: m.id, title: `${(m.a && m.a.name) || "TBD"} vs ${(m.b && m.b.name) || "TBD"} · ${stepName(stepOf(m.step), makeT("fr"))}`, at: m.at, bo: m.bo || 3, url: `${proto}://${host}${stepHref(stepOf(m.step))}`,
  }));
  return new Response(icsFile([...scheduleEvents(list, `${proto}://${host}`), ...steps]), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="vct-emea.ics"', "Cache-Control": "no-store" },
  });
}
