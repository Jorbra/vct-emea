// Copie de seance/lib/widget-script.ts (le script commun aux quatre sites), en JavaScript.
// Le script à coller dans l'appli Scriptable (iPhone), commun aux sites (Séance, Flashback, VCT EMEA, Planning).
// Il lit l'adresse du widget (JSON, avec une « carte »), garde la dernière réponse pour le mode hors ligne,
// et dessine le widget façon « appli » : petit texte en haut, grand titre, grande valeur, deux infos en bas,
// sur un fond (image assombrie, ou dégradé aux couleurs du site). Petit, moyen ou grand.
//
// La carte attendue (champs facultatifs sauf grand) :
// { surtitre, sous, statut, statutLive, grand, logos: [url, url], detail, valeur, basGauche,
//   basDroite: { label, valeur }, image, couleurs: ["#haut", "#bas"] }

/** o: { nom, origin, path, code?, couleurs: [haut, bas], reglages?, query? } */
export function widgetScript(o) {
  const cache = o.nom.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-") + "-widget.json";
  return `// ${o.nom} : widget pour l'écran d'accueil (appli Scriptable)
${o.code ? `// Ce code est personnel : ne le partage pas.\n` : ""}const SITE = ${JSON.stringify(o.origin)};
${o.code ? `const CODE = ${JSON.stringify(o.code)};\n` : ""}${o.reglages ? o.reglages + "\n" : ""}const FOND = ${JSON.stringify(o.couleurs)};

async function charger() {
  const fm = FileManager.local();
  const cache = fm.joinPath(fm.cacheDirectory(), ${JSON.stringify(cache)});
  try {
    const r = new Request(SITE + ${JSON.stringify(o.path)}${o.query ? ` + (${o.query})` : ""});
${o.code ? `    r.headers = { Authorization: "Bearer " + CODE };\n` : ""}    r.timeoutInterval = 20;
    const d = await r.loadJSON();
    const statut = r.response.statusCode;
    if (statut === 401) return { carte: { surtitre: ${JSON.stringify(o.nom.toUpperCase())}, grand: "CODE INCONNU", detail: "Crée un nouveau code sur le site" }, lien: SITE };
    if (statut !== 200) throw new Error(d.erreur || "Erreur " + statut);
    fm.writeString(cache, JSON.stringify(d));
    return d;
  } catch (e) {
    if (fm.fileExists(cache)) {
      const d = JSON.parse(fm.readString(cache));
      d.horsLigne = true;
      return d;
    }
    return { carte: { surtitre: ${JSON.stringify(o.nom.toUpperCase())}, grand: "HORS LIGNE", detail: "Pas de connexion" }, lien: SITE };
  }
}

async function image(url) {
  if (!url) return null;
  try {
    const r = new Request(url);
    r.timeoutInterval = 10;
    return await r.loadImage();
  } catch (e) {
    return null;
  }
}

// Le fond : l'image assombrie (ou les logos en filigrane), sinon un dégradé
async function fond(w, c, taille) {
  const couleurs = c.couleurs && c.couleurs.length === 2 ? c.couleurs : FOND;
  const photo = await image(c.image);
  const logos = !photo && c.logos ? await Promise.all(c.logos.map(image)) : [];
  if (!photo && !logos.some(Boolean)) {
    const g = new LinearGradient();
    g.colors = [new Color(couleurs[0]), new Color(couleurs[1])];
    g.locations = [0, 1];
    g.startPoint = new Point(0, 0);
    g.endPoint = new Point(1, 1);
    w.backgroundGradient = g;
    return;
  }
  const ctx = new DrawContext();
  ctx.size = taille;
  ctx.opaque = true;
  ctx.respectScreenScale = true;
  ctx.setFillColor(new Color(couleurs[1]));
  ctx.fillRect(new Rect(0, 0, taille.width, taille.height));
  if (photo) {
    // remplit le cadre en gardant les proportions
    const k = Math.max(taille.width / photo.size.width, taille.height / photo.size.height);
    const pw = photo.size.width * k, ph = photo.size.height * k;
    ctx.drawImageInRect(photo, new Rect((taille.width - pw) / 2, (taille.height - ph) / 2, pw, ph));
    ctx.setFillColor(new Color(couleurs[1], 0.62));
    ctx.fillRect(new Rect(0, 0, taille.width, taille.height));
  } else {
    const s = taille.height * 1.1;
    if (logos[0]) ctx.drawImageInRect(logos[0], new Rect(-s * 0.2, (taille.height - s) / 2, s, s));
    if (logos[1]) ctx.drawImageInRect(logos[1], new Rect(taille.width - s * 0.8, (taille.height - s) / 2, s, s));
    ctx.setFillColor(new Color(couleurs[1], 0.84));
    ctx.fillRect(new Rect(0, 0, taille.width, taille.height));
  }
  w.backgroundImage = ctx.getImage();
}

function texte(pile, t, police, couleur, lignes) {
  const x = pile.addText(String(t ?? ""));
  x.font = police;
  x.textColor = couleur || Color.white();
  x.lineLimit = lignes || 1;
  x.minimumScaleFactor = 0.6;
  return x;
}

const d = await charger();
const c = d.carte || { grand: d.titre || ${JSON.stringify(o.nom)} };
const famille = config.widgetFamily || "medium";
const petit = famille === "small";
const grandFormat = famille === "large";
const blanc = Color.white();
const doux = new Color("#ffffff", 0.82);

const w = new ListWidget();
w.setPadding(petit ? 12 : 14, petit ? 13 : 16, petit ? 11 : 12, petit ? 13 : 16);
w.url = d.lien || SITE;
await fond(w, c, petit ? new Size(170, 170) : grandFormat ? new Size(364, 382) : new Size(364, 170));

// en haut : le site et le contexte à gauche, le statut à droite
const haut = w.addStack();
haut.layoutHorizontally();
const hg = haut.addStack();
hg.layoutVertically();
texte(hg, c.surtitre || ${JSON.stringify(o.nom.toUpperCase())}, Font.boldSystemFont(petit ? 10 : 11), blanc);
if (c.sous && !petit) texte(hg, c.sous, Font.mediumSystemFont(10), doux);
haut.addSpacer();
if (c.statut) {
  const st = haut.addStack();
  st.centerAlignContent();
  if (c.statutLive) {
    const p = texte(st, "● ", Font.boldSystemFont(petit ? 10 : 11), new Color("#ff3b30"));
  }
  texte(st, c.statut, Font.boldSystemFont(petit ? 10 : 11), blanc);
}

w.addSpacer(petit ? 6 : 8);

// le grand titre, avec les logos de chaque côté s'il y en a
const ligne = w.addStack();
ligne.centerAlignContent();
const logos = c.logos && !petit ? await Promise.all(c.logos.map(image)) : [];
if (logos[0]) {
  const i = ligne.addImage(logos[0]);
  i.imageSize = new Size(30, 30);
  ligne.addSpacer(8);
}
texte(ligne, c.grand, Font.heavySystemFont(petit ? 18 : 24), blanc);
if (logos[1]) {
  ligne.addSpacer(8);
  const i = ligne.addImage(logos[1]);
  i.imageSize = new Size(30, 30);
}
ligne.addSpacer();

// le détail et la grande valeur
const val = w.addStack();
if (petit) val.layoutVertically();
else val.bottomAlignContent();
if (c.detail) {
  texte(val, c.detail, Font.boldSystemFont(petit ? 10 : 13), petit ? doux : blanc);
  if (!petit) val.addSpacer(10);
}
if (c.valeur) texte(val, c.valeur, Font.heavySystemFont(petit ? 30 : 40), blanc);
val.addSpacer();

// grand format : la suite en liste
if (grandFormat && d.lignes && d.lignes.length) {
  w.addSpacer(10);
  for (const l of d.lignes.slice(0, 6)) {
    const s = w.addStack();
    s.centerAlignContent();
    if (l.lien) s.url = l.lien;
    texte(s, l.label, Font.semiboldSystemFont(12), doux);
    s.addSpacer(8);
    texte(s, l.valeur, Font.systemFont(12), blanc);
    s.addSpacer();
    w.addSpacer(4);
  }
}

w.addSpacer();

// en bas : deux infos (ou l'heure de mise à jour en petit format)
const bas = w.addStack();
bas.bottomAlignContent();
if (petit) {
  const quand = d.maj ? new Date(d.maj).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
  texte(bas, (d.horsLigne ? "Hors ligne · " : "") + quand, Font.mediumSystemFont(9), doux);
} else {
  if (c.basGauche) texte(bas, d.horsLigne ? "HORS LIGNE" : c.basGauche, Font.boldSystemFont(10), blanc);
  bas.addSpacer();
  if (c.basDroite) {
    texte(bas, c.basDroite.label + "  ", Font.boldSystemFont(10), doux);
    texte(bas, c.basDroite.valeur, Font.heavySystemFont(12), blanc);
  }
}

w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
if (config.runsInWidget) Script.setWidget(w);
else if (petit) await w.presentSmall();
else if (grandFormat) await w.presentLarge();
else await w.presentMedium();
Script.complete();
`;
}
