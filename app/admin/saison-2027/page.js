import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Season27Editor from "../../../components/Season27Editor";
import { getDb } from "../../../lib/db.js";
import { LANG_COOKIE, normLang } from "../../../lib/i18n.js";
import { season27Editor } from "../../../lib/season27db.js";
import { currentEditor } from "../../../lib/session.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Saison 2027 · Éditeur · VCT EMEA", robots: { index: false } };

/** For the editors only: each step's links, dates, teams, matches and final places. */
export default async function Page() {
  if (!(await currentEditor())) redirect("/admin");
  return <Season27Editor data={await season27Editor(getDb())} lang={normLang((await cookies()).get(LANG_COOKIE)?.value)} />;
}
