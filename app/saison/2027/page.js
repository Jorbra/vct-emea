import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { SeasonHub } from "../../../components/Season27";
import { getDb } from "../../../lib/db.js";
import { LANG_COOKIE, normLang } from "../../../lib/i18n.js";
import { readSoon } from "../../../lib/readsoon.js";
import { seasonFor } from "../../../lib/season27db.js";
import { seesPreviews } from "../../../lib/session.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "La saison 2027 · VCT EMEA", description: "Toutes les étapes de la saison 2027 : VCT EMEA Stage 1 et Game Changers EMEA, avec les équipes, les dates et les résultats." };

export default async function Page() {
  const season = await seasonFor(getDb(), await seesPreviews());
  if (!season) notFound();
  readSoon();
  return <SeasonHub steps={season.steps} kickoff={season.kickoff} lang={normLang((await cookies()).get(LANG_COOKIE)?.value)} />;
}
