// The Scriptable script (iPhone home screen widget) shown on /widget, ready to copy: it reads /api/widget and draws a dark
// widget in the site's colours, small or medium, refreshed every 15 minutes, a tap opening the site. Pure.

/** The script for this site. base: the site's address ("https://…"). */
export function widgetScript(base) {
  const api = `${String(base).replace(/\/+$/, "")}/api/widget`;
  return `// VCT EMEA : widget pour l'écran d'accueil (Scriptable)
// Le prochain match, le score en direct et le dernier résultat.
const API = ${JSON.stringify(api)};

const BG = new Color("#121212");
const BAND = new Color("#5c0b10");
const LIME = new Color("#c9f03c");
const FG = new Color("#e8e8e6");
const MUTED = new Color("#9a9a98");
const RED = new Color("#ff4655");

async function load() {
  try {
    const req = new Request(API);
    req.timeoutInterval = 10;
    const data = await req.loadJSON();
    Keychain.set("vct-emea-widget", JSON.stringify(data));
    return data;
  } catch (e) {
    // pas de réseau : les dernières informations reçues
    if (Keychain.contains("vct-emea-widget")) return JSON.parse(Keychain.get("vct-emea-widget"));
    return { site: "VCT EMEA", titre: "VCT EMEA", lignes: [{ label: "Hors ligne", valeur: "Réessaie plus tard" }], lien: ${JSON.stringify(String(base))} };
  }
}

function build(data, size) {
  const w = new ListWidget();
  const g = new LinearGradient();
  g.colors = [BAND, BG];
  g.locations = [0, 0.55];
  w.backgroundGradient = g;
  w.backgroundColor = BG;
  w.setPadding(12, 14, 12, 14);
  w.url = data.lien;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  const head = w.addStack();
  head.centerAlignContent();
  const mark = head.addText("VCT");
  mark.font = Font.heavySystemFont(12);
  mark.textColor = LIME;
  head.addSpacer(4);
  const title = head.addText("EMEA");
  title.font = Font.heavySystemFont(12);
  title.textColor = FG;
  head.addSpacer();
  const live = (data.lignes || []).some((l) => l.live);
  if (live) {
    const dot = head.addText("● DIRECT");
    dot.font = Font.boldSystemFont(10);
    dot.textColor = RED;
  }
  w.addSpacer(6);

  const lines = (data.lignes || []).slice(0, size === "small" ? 2 : 3);
  lines.forEach((l, i) => {
    if (i > 0) w.addSpacer(size === "small" ? 5 : 6);
    const label = w.addText(String(l.label || "").toUpperCase());
    label.font = Font.semiboldSystemFont(9);
    label.textColor = l.live ? RED : MUTED;
    const value = w.addText(String(l.valeur || ""));
    value.font = Font.boldSystemFont(size === "small" ? 13 : 15);
    value.textColor = FG;
    value.lineLimit = size === "small" ? 2 : 1;
    value.minimumScaleFactor = 0.7;
    if (l.detail && (size !== "small" || i === 0)) {
      const detail = w.addText(String(l.detail));
      detail.font = Font.systemFont(10);
      detail.textColor = MUTED;
      detail.lineLimit = 1;
      detail.minimumScaleFactor = 0.8;
    }
  });
  w.addSpacer();
  return w;
}

const data = await load();
const size = config.widgetFamily || "medium";
const widget = build(data, size);
if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (size === "small") {
  await widget.presentSmall();
} else {
  await widget.presentMedium();
}
Script.complete();
`;
}
