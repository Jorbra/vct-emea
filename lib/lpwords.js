// Liquipedia's tournament texts in the visitor's language. Its format lines follow a few set phrases ("All matches are Bo3",
// "Top 2 teams from each group advance to the Playoffs"…), so they are rebuilt from these phrases; a line that matches none
// stays as Liquipedia wrote it. tr: the site's translation function. Pure.

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, sixteen: 16 };
const num = (w) => (/^\d+$/.test(w) ? Number(w) : WORDS[String(w).toLowerCase()]);
const NUM = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|sixteen)";
const MONTH = `(${MONTHS.join("|")})`;

const monthName = (m, locale) => new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, m, 1)));

/** "September 12th - 22nd, 2025" → "12 – 22 septembre 2025"; "March 26 - May 2, 2025" → "26 mars – 2 mai 2025". */
export function datesText(s, locale) {
  const text = String(s || "").trim();
  const ord = "(?:st|nd|rd|th)?";
  const day = (d, m) => `${Number(d)} ${monthName(m, locale)}`;
  let m = new RegExp(`^${MONTH}\\s+(\\d+)${ord}\\s*[-–]\\s*${MONTH}\\s+(\\d+)${ord},?\\s*(\\d{4})$`, "i").exec(text);
  if (m && m[1].toLowerCase() === m[3].toLowerCase()) return `${Number(m[2])} – ${day(m[4], MONTHS.indexOf(m[1].toLowerCase()))} ${m[5]}`;
  if (m) return `${day(m[2], MONTHS.indexOf(m[1].toLowerCase()))} – ${day(m[4], MONTHS.indexOf(m[3].toLowerCase()))} ${m[5]}`;
  m = new RegExp(`^${MONTH}\\s+(\\d+)${ord}\\s*[-–]\\s*(\\d+)${ord},?\\s*(\\d{4})$`, "i").exec(text);
  if (m) return `${Number(m[2])} – ${day(m[3], MONTHS.indexOf(m[1].toLowerCase()))} ${m[4]}`;
  m = new RegExp(`^${MONTH}\\s+(\\d+)${ord},?\\s*(\\d{4})$`, "i").exec(text);
  if (m) return `${day(m[2], MONTHS.indexOf(m[1].toLowerCase()))} ${m[3]}`;
  return null;
}

/** "Upper Bracket Round 1", "the Playoffs", "Lower Bracket Final and Grand Final" in the visitor's language. */
function names(s, tr) {
  return String(s).replace(/^the\s+/i, "").split(/\s*(?:,|\band\b|&)\s*/).filter(Boolean).map((x) => tr(x.replace(/^the\s+/i, "").trim()));
}
const list = (xs, tr) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ${tr("and")} ${xs[xs.length - 1]}` : xs[0] || "");
const place = (n) => `${n}`;

/** One of Liquipedia's format lines in the visitor's language; lang "en" (or a line no phrase matches) keeps it as written. */
export function formatLine(text, tr, lang, locale) {
  const s = String(text || "").replace(/\s+/g, " ").replace(/\s+\.$/, ".").trim();
  if (lang === "en") return s;
  // a language without this phrase keeps the line as written rather than half in English
  let missing = false;
  const out = rebuild(s, (key, vars) => {
    if ((vars || /bracket$/.test(key)) && tr(key) === key) missing = true;
    return tr(key, vars);
  }, locale);
  return missing ? s : out;
}

function rebuild(s, tr, locale) {
  let m;
  // "Group Stage: September 12th - 22nd, 2025"
  if ((m = /^(.+?)\s*:[\s:]*(.+)$/.exec(s))) {
    const when = datesText(m[2], locale);
    if (when) return `${tr(m[1].trim())} : ${when}`;
  }
  if ((m = new RegExp(`^${NUM} (double[- ]elimination|single round[- ]robin|double round[- ]robin|single[- ]elimination|swiss)(?: format)?( \\(GSL\\))?(?: format)? groups?$`, "i").exec(s))) {
    const kind = m[2].toLowerCase().replace(/-/g, " ");
    return tr(`{n} groups: ${kind}${m[3] ? " (GSL)" : ""}`, { n: num(m[1]) });
  }
  if ((m = new RegExp(`^each group (?:has|consists of|contains) ${NUM} teams?$`, "i").exec(s))) return tr("Each group has {n} teams", { n: num(m[1]) });
  if ((m = /^all matches are (Bo\d)$/i.exec(s))) return tr("All matches are {bo}", { bo: m[1] });
  if ((m = /^all matches \((?:excl\.|except|excluding) (.+)\) are (Bo\d)$/i.exec(s))) return tr("All matches are {bo}, except {list}", { bo: m[2], list: list(names(m[1], tr), tr) });
  if ((m = /^(.+?) (?:are|is) (Bo\d)$/i.exec(s))) return tr("{list}: {bo}", { list: list(names(m[1], tr), tr), bo: m[2] });
  if ((m = new RegExp(`^top ${NUM} teams? (?:from|of|in) each group (?:advance|advances|qualify|qualifies) (?:to|for) (.+)$`, "i").exec(s))) return tr("The top {n} of each group go to {stage}", { n: num(m[1]), stage: list(names(m[2], tr), tr) });
  if ((m = new RegExp(`^bottom ${NUM} teams? (?:from|of|in) each group (?:are|is) eliminated$`, "i").exec(s))) return tr("The last {n} of each group are out", { n: num(m[1]) });
  if ((m = new RegExp(`^(?:${NUM}-team )?(double|single)[- ]elimination bracket$`, "i").exec(s))) {
    const key = m[2].toLowerCase() === "double" ? "Double-elimination bracket" : "Single-elimination bracket";
    return m[1] ? tr(`${key} of {n} teams`, { n: num(m[1]) }) : tr(key);
  }
  if ((m = /^(?:group )?winners (?:have|get|receive) a bye (?:in)?to (?:the )?(.+)$/i.exec(s))) return tr("Group winners go straight to {stage}", { stage: tr(m[1]) });
  if ((m = /^(\d+)(?:st|nd|rd|th)? (?:&|and) (\d+)(?:st|nd|rd|th)? placed teams? (?:advance|advances|go|start) (?:to|in|from) (?:the )?(.+)$/i.exec(s))) return tr("Teams placed {a} and {b} go to {stage}", { a: place(m[1]), b: place(m[2]), stage: tr(m[3]) });
  if ((m = /^(\d+)(?:st|nd|rd|th)? placed teams? (?:start|starts|advance|advances|go) (?:from|to|in) (?:the )?(.+)$/i.exec(s))) return tr("Teams placed {a} start in {stage}", { a: place(m[1]), stage: tr(m[2]) });
  if ((m = /^draw for (?:the )?(.+?) was (?:done|held) live at (.+?)(?: after .*| by .*)?$/i.exec(s))) return tr("{stage} drawn live at {place}", { stage: tr(m[1]), place: m[2].replace(/\.$/, "") });
  if ((m = /^draw for (?:the )?(.+?) was (?:done|held)\b.*$/i.exec(s))) return tr("{stage} drawn", { stage: tr(m[1]) });
  return s;
}

const NATIONS = { English: "en", French: "fr", Turkish: "tr", Arabic: "ar", German: "de", Spanish: "es", Italian: "it", Portuguese: "pt", Brazilian: "pt-BR", Russian: "ru", Ukrainian: "uk", Polish: "pl", Czech: "cs", Korean: "ko", Japanese: "ja", Chinese: "zh", Taiwanese: "zh-Hant", Thai: "th", Vietnamese: "vi", Indonesian: "id", Hindi: "hi", Filipino: "fil", LATAM: "es-419", Spanish_LATAM: "es-419" };

/** A broadcast role such as "Brazilian Commentators" or "Korean Interviewer & Translator", in the visitor's language. */
export function roleText(role, tr, lang, locale) {
  const r = String(role || "").trim();
  if (lang === "en") return r;
  const m = /^(\w+)\s+(.+)$/.exec(r);
  if (m && NATIONS[m[1]] && tr(r) === r) {
    let language = m[1];
    try { language = new Intl.DisplayNames([locale], { type: "language" }).of(NATIONS[m[1]]) || m[1]; } catch { /* the name as written */ }
    const what = m[2].split(/\s*(?:&|\band\b)\s*/).map((x) => tr(x)).join(" & ");
    return `${what} (${language})`;
  }
  return tr(r);
}

/** "Americas Broadcast", "EMEA Broadcasts": a broadcast tab's name. */
export function broadcastTab(name, tr, lang) {
  const n = String(name || "").trim();
  if (lang === "en" || tr(n) !== n) return tr(n);
  const m = /^(.+?)\s+Broadcasts?$/i.exec(n);
  return m ? tr("{region} broadcast", { region: m[1] }) : n;
}
