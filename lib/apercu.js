// New things shown first to the main account and the editors, then to everyone with one switch in the editor (no new
// deployment). Each one is a name here; the switch is saved in the kv table ("apercu:<name>" = "public"). Pure but for the db.

/** The new things that can wait in preview: name -> what it changes (French, as the editor shows it). */
export const APERCU = {
  pictos: { title: "Pictos des rounds", text: "Tête de mort, explosion, spike barré et chrono à la place des symboles, sur la page du match et /live." },
  cartes: { title: "Cartes des joueurs", text: "L'agent en entier en haut de la carte, sans le gros rond à initiale par-dessus." },
  perdant: { title: "Perdant lisible", text: "Le nom de l'équipe perdante en gris clair au lieu d'être presque invisible." },
  logos: { title: "Logos sombres lisibles", text: "Un fond clair discret derrière les logos noirs ou très sombres, en mode sombre (TH, UCAM…)." },
  flash: { title: "Flash des scores", text: "Un score qui change à l'écran (round, carte, série) s'illumine un instant." },
  projection: { title: "Classement suisse projeté", text: "Pendant les matchs, un bouton montre le tableau suisse s'ils finissaient maintenant, avec les places gagnées ou perdues." },
  alertes: { title: "Alertes carte décisive et prolongation", text: "Une notification aux fans des deux équipes quand un match va en carte décisive ou qu'une carte part en prolongation. Une notification ne se prévisualise pas : elles partent seulement une fois ouvert à tout le monde." },
  photos: { title: "Photos des joueurs", text: "La photo de chaque joueur (Liquipedia, sinon vlr.gg) sur sa page et sur les cartes de l'effectif. Elles arrivent au fur et à mesure que les fiches sont relues." },
  resume: { title: "Résumé des matchs", text: "En haut de la page d'un match fini : qui gagne, la carte la plus serrée, le meilleur joueur, en trois phrases." },
  fiche: { title: "Nouvelle page joueur", text: "La page d'un joueur comme sur Liquipedia et vlr.gg : bandeau avec photo, nom, pays, équipe et chiffres clés, onglets (Aperçu, Stats, Matchs, Historique) et fiche d'identité (naissance, âge, autres pseudos, agents signature…).", href: "/stats" },
  // the big update (maj-40)
  direct2: { title: "Direct plus détaillé", text: "Pendant un match : « Balle de carte » et « Balle de match », le score à la mi-temps, « UCAM a gagné les 4 derniers rounds », une étoile pour le meilleur joueur, les prolongations marquées et le dernier round qui clignote, sur la page du match et /live.", href: "/live" },
  match2: { title: "Page du match : partage et heure", text: "Le score dans le titre de l'onglet pendant le direct, « dans 2 h 15 » à côté de l'heure d'un match à venir, et des boutons Partager (menu du téléphone) et Copier le résultat.", href: "/live" },
  recherche: { title: "Recherches récentes et 404 utile", text: "La barre de recherche propose tes 5 dernières recherches, et la page « introuvable » suggère les pages qui ressemblent à l'adresse demandée." },
  rss: { title: "Flux RSS des actualités", text: "Un flux RSS des actualités (/news/rss.xml) et un lien « S'abonner (RSS) » sur la page Actualités.", href: "/news" },
  impression: { title: "Impression propre", text: "Imprimer une page (match, tableau, équipe) n'imprime plus le menu, les bandeaux ni les boutons : seulement le contenu, en noir sur blanc." },
  confort: { title: "Confort de lecture", text: "Une ombre sur le bord des tableaux trop larges pour l'écran (il en reste à faire défiler), des barres de défilement fines aux couleurs du thème, le texte sélectionné aux couleurs du site et une barre de lecture en haut des actualités." },
  stories2: { title: "Nouvelles stories", text: "Les stories des résultats de l'accueil : en fond, la carte jouée floutée aux couleurs du vainqueur, les cartes en vignettes, « Victoire » sous le gagnant, une barre qui avance toute seule (6 s par story, appui long pour mettre en pause), glisser pour passer ou vers le bas pour fermer, et un anneau en dégradé pour celles pas encore vues.", href: "/" },
  // the big wave (grande-vague)
  cartes2: { title: "Cartes et scores plus lisibles", text: "Un petit « Prol. » sur les cartes parties en prolongation (pastilles, page du match), le logo du vainqueur de chaque carte sur la page du match, l'image de la carte dans le tableau des cartes, et des points sous le score qui montrent où en est la série (Bo3 : 2 points par équipe).", href: "/" },
  rounds2: { title: "Les rounds des matchs finis", text: "Sur la page d'un match fini (onglet Stats) : la bande des rounds de chaque carte, qui a gagné les pistols, la plus longue série et la plus grosse remontée. Sur la page d'une équipe : son pourcentage de rounds pistol gagnés. Les matchs déjà lus se complètent petit à petit (une page vlr.gg relue toutes les 2 minutes environ).", href: "/" },
  podium: { title: "Podium des qualifiers", text: "En haut de la page d'un qualifier terminé : le vainqueur, le finaliste et le troisième sur un podium, avec leurs logos et un lien vers leur page.", href: "/" },
  agtable: { title: "Tableau des agents et compétences", text: "Sur la page Agents, un bouton « Toutes les compétences » : chaque agent avec son rôle, ses 4 compétences (C, Q, E, X) en une phrase avec leurs icônes, et ses chiffres sur les tournois du site (taux de choix, cartes gagnées, cartes où il est le plus joué). Les compétences sont relues chaque jour sur valorant-api.com.", href: "/agent?vue=competences" },
  fenetre: { title: "Questions dans une fenêtre du site", text: "Les questions de confirmation (annuler une modification, ouvrir les aperçus, délier Discord, sanctions du bot…) s'ouvrent dans une fenêtre aux couleurs du site au lieu de celle du navigateur." },
  themecompte: { title: "Thème lié au compte", text: "Pour un visiteur connecté à son compte : les couleurs, l'accent, le fond animé, la police, la taille du texte et la densité choisis sur un appareil s'appliquent sur tous ceux où ce compte est connecté. Le choix le plus récent gagne ; un appareil déjà réglé garde ses réglages jusqu'au prochain choix. Sans compte, rien ne change.", href: "/compte" },
  etapes27: { title: "Étapes de la saison 2027", text: "Une page pour chaque étape du VCT EMEA Stage 1 et des Game Changers 2027 (équipes, matchs, tableau, résultats), les équipes qualifiées qui passent toutes seules d'une étape à l'autre, les étapes du mois dans le calendrier et les prochaines sur l'accueil.", href: "/saison/2027" },
  stage1: { title: "VCT EMEA Stage 1", text: "Sur la page du Kickoff et sur le fil de la saison : le parcours du Stage 1 Europe Open 2027, du Kickoff de Berlin à la Cup 1, avec les qualifiers, les play-ins, les playoffs et le nombre d'équipes à chaque étape.", href: "/vctemea/kickoff/overview" },
  gcsaison: { title: "Saison Game Changers 2027", text: "Sur la page Game Changers EMEA : le calendrier de la saison 2027, du Kickoff au GCC, avec les Cash Cups, les phases régionales et le nombre d'équipes qui passent d'une étape à l'autre. En schéma sur ordinateur, mois par mois sur téléphone.", href: "/vctgcemea" },
  cartes3: { title: "Cartes de résultats plus claires", text: "Les cartes des derniers résultats : les deux équipes à la même hauteur d'une carte à l'autre, des scores plus grands, celui du perdant en gris, et les cartes jouées en colonnes bien alignées (carte, logos, score).", href: "/" },
  ecran: { title: "Écran qui reste allumé", text: "Sur l'écran secondaire et sur /live avec un stream, l'écran du téléphone ne se met plus en veille pendant le match.", href: "/live" },
  widget: { title: "Widget iPhone", text: "Une page /widget qui explique comment mettre le prochain match sur l'écran d'accueil de l'iPhone avec l'appli gratuite Scriptable : un widget façon appli, avec les sigles et les logos des deux équipes (aussi en filigrane), le jour et l'heure (le score pendant un match), le dernier résultat, en petit, moyen ou grand format. Le script est prêt à copier, et un lien est dans le panneau « Plus ».", href: "/widget" },
  visuels: { title: "Site plus vivant", text: "Le match à la une de l'accueil en bandeau aux couleurs des deux équipes, avec leurs logos en grand en filigrane et l'image de la carte jouée derrière ; des badges ronds pour « En direct », « Prochain match » et « Terminé » ; des lignes de résultats et des tuiles qui réagissent au survol (le gagnant en gras, le perdant en gris) ; une silhouette de page de match pendant son chargement ; et chaque page qui apparaît en fondu.", href: "/" },
  visuel2: { title: "Encore plus de visuel", text: "Sur la page d'un match : une courbe du score manche par manche pour chaque carte (qui menait, de combien, la mi-temps et la prolongation marquées), en direct comme une fois fini. Sur le classement de puissance : le top 3 sur un podium aux couleurs des équipes, des médailles et des barres à la couleur de chaque équipe. Sur les cartes de match (accueil, calendrier) : l'image de la carte jouée en fond.", href: "/puissance" },
  tournoi: { title: "Page tournoi complète", text: "La page d'un tournoi (ouverte depuis le palmarès d'une équipe ou la recherche) avec tout ce que donnent Liquipedia et vlr.gg, en onglets : Aperçu (présentation, format, résultats), Matchs (chaque carte avec les agents, les K/D/A de chaque joueur et le veto), Classements des groupes, Équipes (effectifs, staff, pays), Stats (ACS, ADR, KAST, K/D par joueur, cartes choisies et bannies, côtés) et Diffusion (casters, analystes). Chaque tournoi se complète la prochaine fois qu'il est ouvert.", href: "/tournament/VCT/2025/Champions" },
  visuel3: { title: "Records et badges", text: "Sur la page d'un tournoi : ses records (carte la plus serrée, plus large victoire, carte la plus longue, cartes en prolongation, séries allées en carte décisive). Sur les cartes de résultats : un badge « Map décisive » ou « Prolongation ». Une équipe sans logo a ses initiales sur une couleur à elle au lieu du logo Valorant gris.", href: "/vctemea/eu/playoff/overview" },
  refonte4: { title: "Refonte 4 : les finitions des pages", text: "Les finitions par-dessus la refonte 3 (elle allume aussi les trois premières) : les grands titres tiennent sur deux lignes, les onglets de section des tournois en pastilles, le calendrier en cases arrondies avec aujourd’hui entouré et les jours chargés en cyan, le top 10 des stats en barres dégradées avec le podium en or, argent et bronze, une barre de défilement aux couleurs du site et un anneau de focus net pour le clavier.", href: "/calendar" },
  refonte3: { title: "Refonte 3 : la mise en page en grand", text: "La refonte 2 poussée jusqu’à la mise en page (elle allume aussi les deux premières) : un grand bandeau d’accueil avec des chiffres géants, des tuiles de raccourcis en couleur, les équipes du Kickoff en grandes tuiles, les cartes de tournoi coiffées d’une bande de couleur, les fiches joueur et équipe en grand avec leurs chiffres en dégradé, les icônes de navigation dans des pastilles. Rien n’est retiré.", href: "/" },
  refonte2: { title: "Refonte 2 : un style plus marqué", text: "Une version beaucoup plus marquée de la refonte (elle l’allume aussi) : titres en police Chakra Petch, un deuxième accent violet-cyan à côté du vert, un fond à fine grille et halos colorés, les grands titres en dégradé, des cartes en verre qui se soulèvent au survol, des titres de section soulignés, des tableaux à lignes alternées, la page affichée en pastille pleine dans la navigation. Rien n’est retiré.", href: "/" },
  refonte: { title: "Refonte du site", text: "Un nouveau design pour tout le site, sans rien enlever : des fonds plus profonds, un texte plus lisible (police Inter), des cartes arrondies avec une ombre douce à la place des coins coupés, des onglets en pastilles (celui affiché allumé en vert), une barre du haut en verre et une colonne de navigation repensée sur grand écran. Le thème clair et les palettes restent disponibles.", href: "/" },
};

const key = (name) => `apercu:${name}`;

/** { name: true } for the new things open to everyone. */
export function publicApercu(db) {
  // one read for them all, kept 10 seconds (forgotten when one is opened or put back): every page asks, and one read per
  // new thing was as many trips to Turso
  const kept = globalThis.__apercuOpen;
  if (kept && kept.db === db && Date.now() - kept.at < 10000) return kept.out;
  const saved = {};
  for (const r of db.prepare("SELECT key, value FROM kv WHERE key LIKE ?").all("apercu:%")) saved[r.key] = r.value;
  const out = {};
  for (const name of Object.keys(APERCU)) out[name] = saved[key(name)] === JSON.stringify("public");
  globalThis.__apercuOpen = { db, at: Date.now(), out };
  return out;
}

/** The names a visitor sees: every one for an editor, those open to everyone otherwise. */
export function shownApercu(db, editor) {
  const open = publicApercu(db);
  return Object.keys(APERCU).filter((name) => editor || open[name]);
}

/** Opens a new thing to everyone (on: true) or puts it back in preview. { ok, message } | { ok: false, status, error }. */
export function setApercu(db, name, on) {
  if (!APERCU[name]) return { ok: false, status: 400, error: "Unknown new thing." };
  db.prepare("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(key(name), JSON.stringify(on ? "public" : "preview"));
  globalThis.__apercuOpen = null;
  return { ok: true, message: on ? `Nouveauté ouverte à tout le monde : ${APERCU[name].title}` : `Nouveauté remise en aperçu éditeurs : ${APERCU[name].title}` };
}

/** The same for several at once: one change in the history, so one undo takes them all back. */
export function setManyApercu(db, names, on) {
  const list = [...new Set((Array.isArray(names) ? names : []).map(String))];
  if (!list.length || list.some((n) => !Object.hasOwn(APERCU, n))) return { ok: false, status: 400, error: "Unknown new thing." };
  if (list.length === 1) return setApercu(db, list[0], on);
  db.transaction(() => list.forEach((n) => setApercu(db, n, on)))();
  globalThis.__apercuOpen = null;
  return { ok: true, message: `${list.length} nouveautés ${on ? "ouvertes à tout le monde" : "remises en aperçu éditeurs"} : ${list.map((n) => APERCU[n].title).join(", ")}` };
}
