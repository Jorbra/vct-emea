import { cookies } from "next/headers";
import { AgentsPage } from "../../components/AgentPages";
import { agentsOverview, roleLeaders } from "../../lib/agentpage.js";
import { agentTable } from "../../lib/agentkit.js";
import { LANG_COOKIE, normLang } from "../../lib/i18n.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agents · VCT EMEA", description: "Les agents joués sur les tournois du VCT EMEA : taux de choix, victoires et compétences de chaque agent." };

export default async function Page({ searchParams }) {
  const q = await searchParams;
  const view = q && q.vue === "competences" ? "table" : "cards";
  return <AgentsPage list={agentsOverview()} leaders={roleLeaders()} kit={await agentTable()} view={view} lang={normLang((await cookies()).get(LANG_COOKIE)?.value)} />;
}
