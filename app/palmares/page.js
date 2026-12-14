import { cookies } from "next/headers";
import { HallOfFamePage } from "../../components/Round8Pages";
import { getDb, getState } from "../../lib/db.js";
import { LANG_COOKIE, normLang } from "../../lib/i18n.js";
import { powerRanking } from "../../lib/round6.js";
import { seasonHonours } from "../../lib/round8.js";
import { getSeason, listSeasons } from "../../lib/seasons.js";
import { readDetails, tournamentStats } from "../../lib/tstats.js";

/** The season's best player by rating (6 maps at least), as the home page's podium counts it: shown when no MVP is saved. */
function bestPlayer(db, state) {
  try {
    const p = tournamentStats(state, readDetails(db, "")).players.filter((x) => x.maps >= 6 && x.r != null).sort((a, b) => b.r - a.r)[0];
    return p ? { name: p.name, slug: p.slug, r: p.r } : null;
  } catch { return null; }
}

export const dynamic = "force-dynamic";
export const metadata = { title: "Palmarès · VCT EMEA", description: "Les vainqueurs, l'équipe la plus forte et le MVP de chaque saison." };

export default async function Page() {
  const db = getDb();
  const state = getState(db);
  const seasons = [{ key: "now", name: "Saison 2027", current: true, ...seasonHonours(state, powerRanking(state)) }];
  if (!seasons[0].mvp) seasons[0].best = bestPlayer(db, state);
  for (const s of listSeasons(db)) {
    const old = getSeason(db, s.slug);
    if (!old) continue;
    try { seasons.push({ key: s.slug, name: s.name, href: `/archives/${s.slug}`, ...seasonHonours(old.state, powerRanking(old.state)) }); } catch { /* an archive from an older shape */ }
  }
  return <HallOfFamePage seasons={seasons} lang={normLang((await cookies()).get(LANG_COOKIE)?.value)} />;
}
