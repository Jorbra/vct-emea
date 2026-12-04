// The phone's "More" panel, put in order: the pages in four groups, a search over
// their names, and the last pages opened from it on this device. Pure but for localStorage in pushRecent/readRecent.

/** [group title, [[href, label, icon], ...]]: the labels are the English words, translated by the page. */
export const MORE_GROUPS = [
  ["Tonight and games", [["/ce-soir", "Tonight", "📺"], ["/jour", "Day recap", "📋"], ["/moi", "My week", "🗓️"], ["/jeux", "Games of the day", "🎮"], ["/fantasy", "Fantasy", "⭐"], ["/quiz", "Quiz", "❓"]]],
  ["Stats and rankings", [["/stats", "Stats", "📊"], ["/puissance", "Power ranking", "⚡"], ["/tierlist", "Tier list", "🔠"], ["/simulateur", "Qualification simulator", "🎲"], ["/palmares", "Hall of fame", "🏆"], ["/rivalites", "Rivalries", "⚔️"], ["/saison", "The season's feed", "🗞️"]]],
  ["Teams and players", [["/agent", "Agents", "🦸"], ["/map", "Maps", "🗺️"], ["/equipes", "Compare teams", "⚖️"], ["/compare", "Compare players", "👥"], ["/pays", "Countries", "🌍"], ["/transfers", "Transfers", "🔁"], ["/lft", "LFT", "🔎"]]],
  ["Info", [["/news", "News", "📰"], ["/format", "How the events work", "📘"], ["/lexique", "Glossary", "📖"], ["/archives", "Archives of past seasons", "🗄️"], ["/compte", "My account", "⚙️"], ["/widget", "Home screen widget", "📱", "widget"], ["/about", "About", "ℹ️"]]],
];

export const RECENT_KEY = "vct-recent-pages";
const RECENT_MAX = 4;

// lower case, without accents, for a search that finds "resume" in "Récap" and "equipe" in "Équipes"
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** The pages whose name (translated by tr, or the English one) or address holds every word of the query. */
export function filterPages(groups, query, tr = (x) => x) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const all = groups.flatMap(([, list]) => list);
  if (!words.length) return all;
  return all.filter(([href, label]) => {
    const text = `${fold(tr(label))} ${fold(label)} ${fold(href)}`;
    return words.every((w) => text.includes(w));
  });
}

/** The list of recent pages with href put first (kept once, RECENT_MAX at most); unknown pages leave it as it is. */
export function addRecent(list, href, groups = MORE_GROUPS) {
  const known = new Set(groups.flatMap(([, l]) => l.map(([h]) => h)));
  const prev = Array.isArray(list) ? list.filter((h) => known.has(h)) : [];
  if (!known.has(href)) return prev.slice(0, RECENT_MAX);
  return [href, ...prev.filter((h) => h !== href)].slice(0, RECENT_MAX);
}

/** The recent pages saved on this device. */
export function readRecent() {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return addRecent(v, ""); } catch { return []; }
}

/** Notes that the page at path was opened (only the pages of the panel count). */
export function pushRecent(path) {
  try {
    const next = addRecent(readRecent(), path);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* private mode: no recent pages */ }
}
