import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import StepPage from "../../../../../components/Season27";
import { shownApercu } from "../../../../../lib/apercu.js";
import { getDb } from "../../../../../lib/db.js";
import { LANG_COOKIE, makeT, normLang } from "../../../../../lib/i18n.js";
import { readSoon } from "../../../../../lib/readsoon.js";
import { CIRCUITS, stepAt, stepHref, stepName } from "../../../../../lib/season27.js";
import { stepPage } from "../../../../../lib/season27db.js";
import { seesPreviews } from "../../../../../lib/session.js";

export const dynamic = "force-dynamic";

/** One step of the 2027 season: its teams, matches and results. */
export default async function Page({ params }) {
  const { circuit, step } = await params;
  const db = getDb();
  if (!shownApercu(db, await seesPreviews()).includes("etapes27")) notFound();
  const s = stepAt(circuit, step);
  if (s && s.old) redirect(stepHref(s));
  const data = await stepPage(db, circuit, step);
  if (!data) notFound();
  readSoon();
  return <StepPage data={data} lang={normLang((await cookies()).get(LANG_COOKIE)?.value)} />;
}

export async function generateMetadata({ params }) {
  const { circuit, step } = await params;
  const s = stepAt(circuit, step);
  return { title: s ? `${stepName(s, makeT("fr"))} · ${CIRCUITS[circuit]} 2027` : "VCT EMEA" };
}
