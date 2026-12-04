import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import WidgetPage from "../../components/WidgetPage";
import { LANG_COOKIE, normLang } from "../../lib/i18n.js";
import { getDb, getState } from "../../lib/db.js";
import { isAdmin } from "../../lib/session.js";
import { shownApercu } from "../../lib/apercu.js";
import { widgetData } from "../../lib/widget.js";
import { widgetScript } from "../../lib/widgetscript.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Widget iPhone · VCT EMEA", description: "Le prochain match, le score en direct et le dernier résultat sur l'écran d'accueil de l'iPhone, avec Scriptable." };

export default async function Page() {
  const db = getDb();
  if (!shownApercu(db, await isAdmin()).includes("widget")) notFound();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;
  const lang = normLang((await cookies()).get(LANG_COOKIE)?.value);
  return <WidgetPage lang={lang} data={widgetData(getState(db), { base, lang })} script={widgetScript(base)} />;
}
