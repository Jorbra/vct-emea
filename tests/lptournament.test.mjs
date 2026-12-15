import test from "node:test";
import assert from "node:assert/strict";
import { parseTournamentMore, parseTournamentStats, tournamentTabs } from "../lib/lptournament.js";
import { countStats, mergeTournament } from "../lib/tournamentview.js";
import { tournamentDue } from "../lib/teamfetch.js";

const head = (id, text, level = 2) => `<div class="mw-heading"><h${level} id="${id}">${text}</h${level}></div>`;
const flag = (country) => `<span class="flag"><img alt="${country}" src="/commons/images/thumb/1/12/x.png/36px-x.png" /></span>`;
const member = (name, country, role = "") => `<div class="team-participant-card&#95;&#95;member"><div class="team-participant-card&#95;&#95;member-name"><div class="block-player">${flag(country)}<span class="name"><a href="/valorant/${name}" title="${name}">${name}</a></span></div></div>${role ? `<div class="team-participant-card&#95;&#95;member-role-right">${role}</div>` : ""}</div>`;
const card = (team, players, staff) => `<div class="general-collapsible collapsed team-participant-card"><div class="team-participant-card&#95;&#95;opponent-full"><span class="team-template-image-icon"><a href="/valorant/${team}" title="${team}"><img src="/commons/images/thumb/a/ab/${team}.png/40px-x.png" /></a></span></div><div class="team-participant-card&#95;&#95;label"><span>Qualified</span></div><span class="team-participant-card&#95;&#95;qualifier-details"><a title="x">EMEA Stage 2</a></span>
  <div class="switch-pill-option toggle-area-button" data-toggle-area-btn="1" data-switch-value="1">Main</div><div class="switch-pill-option toggle-area-button" data-toggle-area-btn="2" data-switch-value="2">Staff</div>
  <div class="toggle-area-content-active" data-toggle-area-content="1">${players}</div><div class="toggle-area-content-inactive" data-toggle-area-content="2">${staff}</div></div>`;
const agents = (list, right = false) => `<div class="brkts-popup-body-element-thumbs brkts-champion-icon${right ? " brkts-popup-body-element-thumbs-right" : ""} mobile-hide">${list.map((a) => `<div class=""><a title="${a}"><img alt="${a}" src="x" /></a></div>`).join("")}</div>`;
const score = (n, def, atk) => `<div class="brkts-popup-body-detailed-scores-container"><div class="brkts-popup-body-detailed-scores-main-score">${n}</div><div class="brkts-popup-body-detailed-scores"><span class="brkts-popup-body-detailed-score brkts-valorant-score-color-def">${def}</span><span class="brkts-popup-body-detailed-score brkts-valorant-score-color-atk">${atk}</span><span class="brkts-popup-body-detailed-score brkts-valorant-score-color-def"></span><span class="brkts-popup-body-detailed-score brkts-valorant-score-color-atk"></span></div></div>`;
const player = (name, agent, kda, flipped = false) => `<div class="brkts-popup-game-detail-player${flipped ? " flipped" : ""}"><div class="brkts-popup-game-detail-player-character"><a title="${agent}"><img alt="${agent}" /></a></div><a href="/valorant/${name}" title="${name}">${name}</a><div class="brkts-popup-game-detail-player-stats"><div>${kda.join('<span class="slash">/</span>')}</div></div></div>`;
const opponent = (name) => `<div class="brkts-opponent-entry brkts-opponent-hover" aria-label="${name}"><div class="brkts-opponent-score-inner">X</div></div>`;
// a bracket match: the two sides, then its details (one map, two players a side), the veto and the vlr.gg link
const bracketMatch = (a, b, sa, sb) => `<div class="brkts-match brkts-match-popup-wrapper brkts-match-has-details">
  <div class="brkts-opponent-entry brkts-opponent-hover" aria-label="${a}"><div class="brkts-opponent-score-inner">${sa}</div></div>
  <div class="brkts-opponent-entry brkts-opponent-hover" aria-label="${b}"><div class="brkts-opponent-score-inner">${sb}</div></div>
  <span data-timestamp="1758812400"></span> (Bo3)
  <div class="brkts-popup-body-grid"><div class="brkts-popup-body-grid-row"><div class="brkts-popup-body-grid-row-detail"><div class="brkts-popup-spaced">${agents(["Omen", "Sova"])}${score(13, 2, 11)}</div><div class="brkts-popup-spaced"><a href="/valorant/Haven" title="Haven">Haven</a></div><div class="brkts-popup-spaced">${score(11, 10, 1)}${agents(["Viper", "Neon"], true)}</div></div></div></div>
  <div class="brkts-popup-game-detail"><div class="brkts-popup-game-detail-header"><div class="brkts-popup-game-detail-header-summary">Game 1 - <a href="/valorant/Haven" title="Haven">Haven</a></div></div><div class="brkts-popup-game-detail-player-container">${player("Boaster", "Omen", [10, 17, 6])}${player("kaajak", "Sova", [22, 12, 5])}${player("MaKo", "Viper", [15, 14, 6], true)}${player("BeYN", "Neon", [16, 19, 1], true)}</div></div>
  <div class="brkts-popup-veto"><div class="brkts-popup-veto-row"><div></div><div><b>Start Map Veto</b></div></div><div class="brkts-popup-veto-row"><div><a title="Abyss">Abyss</a></div><div><div class="generic-label" data-label-type="veto-ban">BAN</div></div><div><a title="Sunset">Sunset</a></div></div><div class="brkts-popup-veto-row"><div><div class="generic-label" data-label-type="veto-decider">DECIDER</div></div><div><a title="Lotus">Lotus</a></div><div></div></div></div>
  <a href="https://vlr.gg/542264">vlr</a></div>`;

const PAGE = `${head("About", "About")}<p><b>Champions</b> is the last event.</p>
  ${head("Format", "Format", 3)}<ul><li><b>Group Stage:</b> September<ul><li>GSL groups</li><li>Bo3<div class="general-collapsible"><div>Hidden draw details</div></div></li></ul></li><li><b>Playoffs:</b> October</li></ul>
  ${head("Participants", "Participants")}${card("Fnatic", member("Boaster", "United Kingdom") + member("kaajak", "Poland"), member("CoJo", "United Kingdom", "Head Coach"))}${card("DRX", member("MaKo", "South Korea") + member("BeYN", "South Korea"), "")}
  ${head("Group_A", "Group A", 3)}<div class="table2 table2--generic standings-group"><div class="table2&#95;&#95;title">Group A</div><table class="table2&#95;&#95;table"><tr class="table2&#95;&#95;row--head"><th>#</th><th></th><th>Participant</th><th>Match</th><th>Game</th></tr>
    <tr class="table2&#95;&#95;row--body" data-toggle-area-content="1" data-position-status="down"><td>1</td><td></td><td><a href="/valorant/DRX" title="DRX">DRX</a></td><td>1 - 0</td><td>2 - 0</td></tr>
    <tr class="table2&#95;&#95;row--body" data-toggle-area-content="2" data-position-status="up"><td>1</td><td></td><td><a href="/valorant/Fnatic" title="Fnatic">Fnatic</a></td><td>2 - 0</td><td>4 - 1</td></tr>
    <tr class="table2&#95;&#95;row--body" data-toggle-area-content="2" data-position-status="down"><td>2</td><td></td><td><a href="/valorant/DRX" title="DRX">DRX</a></td><td>1 - 2</td><td>3 - 4</td></tr></table></div>
  ${head("Playoffs", "Playoffs", 3)}<div class="brkts-bracket-wrapper"><div class="brkts-bracket"><div class="brkts-round-header"><div class="brkts-header brkts-header-div">Semifinals<div class="brkts-header-option">SF</div></div><div class="brkts-header brkts-header-div">Grand Final Grand Final<div class="brkts-header-option">GF</div></div></div>
    <div class="brkts-round-body"><div class="brkts-round-lower"><div class="brkts-round-body"><div class="brkts-round-center">${bracketMatch("Fnatic", "DRX", 2, 1)}</div></div></div><div class="brkts-round-center">${bracketMatch("Fnatic", "TBD", "", "")}</div></div></div></div>
  ${head("Talent", "Talent", 3)}<ul class="tabs"><li class="tab1 active">English Broadcast</li></ul><div class="content1"><div class="template-box"><ul><li><b>Hosts:</b><ul><li>${flag("United States")}&#160;<a href="/valorant/Goldenboy" title="Goldenboy">Goldenboy</a>&#160;(Alex Mendez)</li></ul></li></ul></div></div>
  ${head("Streams", "Streams", 3)}`;

test("tournament page: reads the format, the teams, the group tables, the matches and the talent", () => {
  const t = parseTournamentMore(PAGE);
  assert.deepEqual(t.about, ["Champions is the last event."]);
  assert.deepEqual(t.format.map((l) => [l.depth, l.text]), [[0, "Group Stage: September"], [1, "GSL groups"], [1, "Bo3"], [0, "Playoffs: October"]]);
  assert.equal(t.participants.length, 2);
  assert.deepEqual(t.participants[0], {
    team: "Fnatic", logo: "a/ab/Fnatic.png", logoDark: "", label: "Qualified", qualifier: "EMEA Stage 2",
    rosters: [{ title: "Main", members: [{ name: "Boaster", cc: "gb", role: "" }, { name: "kaajak", cc: "pl", role: "" }] }, { title: "Staff", members: [{ name: "CoJo", cc: "gb", role: "Head Coach" }] }],
  });
  // a table with its state after each round keeps the last round; the team is in the "Participant" column
  assert.deepEqual(t.standings, [{ title: "Group A", columns: ["Match", "Game"], rows: [
    { place: "1", team: "Fnatic", logo: "", logoDark: "", cells: ["2 - 0", "4 - 1"], status: "up" },
    { place: "2", team: "DRX", logo: "", logoDark: "", cells: ["1 - 2", "3 - 4"], status: "down" },
  ] }]);
  assert.equal(t.matches.length, 2);
  const [sf, gf] = t.matches;
  assert.equal(sf.stage, "Semifinals");
  assert.equal(gf.stage, "Grand Final");
  assert.deepEqual([sf.a, sf.b, sf.sa, sf.sb, sf.bo, sf.vlr], ["Fnatic", "DRX", 2, 1, 3, "https://vlr.gg/542264"]);
  assert.deepEqual([gf.a, gf.b], ["Fnatic", ""]);
  assert.deepEqual(sf.games[0], {
    map: "Haven", sa: 13, sb: 11, ha: [2, 11], hb: [10, 1], aa: ["Omen", "Sova"], ab: ["Viper", "Neon"],
    players: [["a", "Boaster", "Omen", 10, 17, 6], ["a", "kaajak", "Sova", 22, 12, 5], ["b", "MaKo", "Viper", 15, 14, 6], ["b", "BeYN", "Neon", 16, 19, 1]],
  });
  assert.deepEqual(sf.veto, [{ kind: "ban", a: "Abyss", b: "Sunset" }, { kind: "decider", a: "Lotus", b: "" }]);
  assert.deepEqual(t.talent, [{ tab: "English Broadcast", roles: [{ role: "Hosts", people: [{ id: "Goldenboy", name: "Alex Mendez", cc: "us" }] }] }]);
  assert.deepEqual(parseTournamentMore("<p>nothing</p>"), { about: [], format: [], participants: [], standings: [], matches: [], talent: [] });
});

test("tournament page: the stages on pages of their own, and the Statistics page", () => {
  const links = '<a href="/valorant/VCT/2025/EMEA_League/Stage_1/Group_Stage">G</a><a href="/valorant/VCT/2025/EMEA_League/Stage_1/Statistics">S</a><a href="/valorant/VCT/2025/EMEA_League/Stage_1/Additional_Content">A</a><a href="/valorant/VCT/2025/EMEA_League/Stage_1/Group_Stage">again</a><a href="/valorant/VCT/2025/EMEA_League">up</a><a href="/valorant/VCT/2025/EMEA_League/Stage_1/A/B">deeper</a>';
  assert.deepEqual(tournamentTabs(links, "VCT/2025/EMEA League/Stage 1"), ["Group_Stage", "Statistics"]);
  const stats = `${head("Player_Statistics", "Player Statistics")}<table><tr><th>#</th><th>Player</th><th>Team</th><th>Agents</th><th>ACS</th></tr>
    <tr><td>1</td><td>${flag("Poland")}<span class="name"><a title="Kaajak">kaajak</a></span></td><td><a title="Fnatic"><img alt="Fnatic" /></a><a><img alt="Fnatic" /></a></td><td><img alt="Yoru" /><img alt="Raze" /></td><td>251</td></tr></table>
    ${head("Side_Statistics", "Side Statistics", 3)}<table><tr><th>Map</th><th>Atk Wins</th></tr><tr><td>Ascent</td><td>130 ( 45.8% )</td></tr></table>`;
  assert.deepEqual(parseTournamentStats(stats), [
    { title: "Player Statistics", columns: ["#", "Player", "Team", "Agents", "ACS"], rows: [{ cells: ["1", "kaajak", "Fnatic", "Yoru, Raze", "251"], cc: "pl" }] },
    { title: "Side Statistics", columns: ["Map", "Atk Wins"], rows: [{ cells: ["Ascent", "130 (45.8%)"], cc: "" }] },
  ]);
});

test("tournament page: the stages joined to the main page, the logos and links, and the numbers counted from the matches", () => {
  const main = parseTournamentMore(PAGE);
  const entry = {
    page: "VCT/2025/Champions", placements: [{ place: "1", team: "Fnatic", logo: "f.png", logoDark: "", prize: "$1" }], ...main,
    tabs: ["Group_Stage", "Statistics"],
    parts: { Group_Stage: { standings: [{ title: "Group A", columns: [], rows: [{ place: "1", team: "KOI", logo: "k.png", logoDark: "", cells: [], status: "" }] }], matches: [{ stage: "Week 1", a: "KOI", b: "DRX", games: [], veto: [] }] }, Statistics: { stats: [{ title: "Player Statistics", columns: ["#", "Player"], rows: [{ cells: ["1", "Derke"], cc: "fi" }] }] } },
  };
  const v = mergeTournament(entry, { teams: { fnatic: {} }, people: { boaster: {}, derke: {} } });
  assert.equal(v.complete, true);
  assert.deepEqual(v.matches.map((m) => m.stage), ["Week 1", "Semifinals", "Grand Final"]);
  // a stage's own page wins over the same table on the main page
  assert.deepEqual(v.standings.map((s) => s.rows[0].team), ["KOI"]);
  assert.deepEqual(v.logos.Fnatic, { logo: "a/ab/Fnatic.png", logoDark: "", href: "/team/fnatic" });
  assert.equal(v.logos.KOI.href, "");
  assert.deepEqual(v.people, { Boaster: "/player/boaster", Derke: "/player/derke" });
  assert.equal(v.stats[0].title, "Player Statistics");
  assert.equal(mergeTournament({ page: "x", placements: [] }).complete, false);
  const c = countStats([main.matches[0]]);
  assert.deepEqual(c.players.map((p) => [p.name, p.team, p.maps, p.k, p.agents[0]]), [["kaajak", "Fnatic", 1, 22, "Sova"], ["MaKo", "DRX", 1, 15, "Viper"], ["BeYN", "DRX", 1, 16, "Neon"], ["Boaster", "Fnatic", 1, 10, "Omen"]]);
  assert.deepEqual(c.agents.map((a) => [a.agent, a.rate]), [["Omen", 0.5], ["Sova", 0.5], ["Viper", 0.5], ["Neon", 0.5]]);
  assert.deepEqual(c.maps.find((m) => m.map === "Haven"), { map: "Haven", played: 1, picks: 0, bans: 0, deciders: 0 });
  assert.deepEqual(c.maps.find((m) => m.map === "Lotus"), { map: "Lotus", played: 0, picks: 0, bans: 0, deciders: 1 });
});

test("tournament page: read again after 6 hours while it is on, 2 weeks once over, and at once when its matches were never kept", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");
  const at = (h) => new Date(now - h * 3600000).toISOString();
  assert.equal(tournamentDue(undefined, now), true);
  assert.equal(tournamentDue({ page: "x", fetched: at(1), end: "2025-10-05" }, now), true); // saved before the matches were kept
  assert.equal(tournamentDue({ page: "x", fetched: at(1), end: "2026-12-10", matches: [], image: "", links: [] }, now), false);
  assert.equal(tournamentDue({ page: "x", fetched: at(1), end: "2026-12-10", matches: [] }, now), true); // saved before the full logo was kept
  assert.equal(tournamentDue({ page: "x", fetched: at(7), end: "2026-12-10", matches: [] }, now), true);
  assert.equal(tournamentDue({ page: "x", fetched: at(7 * 24), end: "2025-10-05", matches: [], image: "", links: [] }, now), false);
  assert.equal(tournamentDue({ page: "x", fetched: at(15 * 24), end: "2025-10-05", matches: [] }, now), true);
});

test("Liquipedia's format lines and broadcast roles in French", async () => {
  const { formatLine, roleText, broadcastTab, datesText } = await import("../lib/lpwords.js");
  const { makeT } = await import("../lib/i18n.js");
  const fr = makeT("fr");
  const f = (s) => formatLine(s, fr, "fr", "fr-FR");
  assert.equal(datesText("September 12th - 22nd, 2025", "fr-FR"), "12 – 22 septembre 2025");
  assert.equal(datesText("May 8 - May 18, 2025", "fr-FR"), "8 – 18 mai 2025");
  assert.equal(f("Group Stage: September 12th - 22nd, 2025"), "Phase de groupes : 12 – 22 septembre 2025");
  assert.equal(f("Four Double-Elimination Format (GSL) Groups"), "4 groupes en double élimination (GSL)");
  assert.equal(f("Each group has six teams"), "6 équipes par groupe");
  assert.equal(f("All matches are Bo3"), "Tous les matchs en Bo3");
  assert.equal(f("Lower Bracket Final and Grand Final are Bo5"), "Finale du tableau inférieur et Finale : en Bo5");
  assert.equal(f("Top 2 teams from each group advance to the Playoffs"), "Les 2 premiers de chaque groupe vont en Playoffs");
  assert.equal(f("Something nobody wrote a rule for"), "Something nobody wrote a rule for");
  assert.equal(formatLine("All matches are Bo3", fr, "en", "en-GB"), "All matches are Bo3");
  // a language without the phrase keeps the line as written
  assert.equal(formatLine("All matches are Bo3", makeT("tr"), "tr", "tr-TR"), "All matches are Bo3");
  assert.equal(roleText("Korean Commentators", fr, "fr", "fr-FR"), "Commentateurs (coréen)");
  assert.equal(roleText("Hosts", fr, "fr", "fr-FR"), "Présentateurs");
  assert.equal(broadcastTab("EMEA Broadcasts", fr, "fr"), "Diffusion EMEA");
});

test("a tournament's full logo is read from its infobox, with its dark version", async () => {
  const { parseTournamentPage } = await import("../lib/teaminfo.js");
  const pic = (mode, dir, name) => `<div class="infobox-image ${mode}"><div class="center"><div class="floatnone"><a href="/valorant/File:${name}" class="image"><img alt="" src="/commons/images/thumb/${dir}/${name}/600px-${name}" /></a></div></div></div>`;
  const box = (inner) => `<div class="infobox-image-wrapper">${inner}</div><div><div class="infobox-header">League Information</div></div><img src="/commons/images/thumb/a/aa/Team.png/60px-Team.png" />`;
  const both = parseTournamentPage(box(pic("lightmode", "5/5c", "Cup_lightmode.png") + pic("darkmode", "9/93", "Cup_darkmode.png")));
  assert.deepEqual([both.image, both.imageDark], ["5/5c/Cup_lightmode.png", "9/93/Cup_darkmode.png"]);
  const one = parseTournamentPage(box(pic("lightmode", "9/92", "Cup_allmode.png") + pic("darkmode", "9/92", "Cup_allmode.png")));
  assert.deepEqual([one.image, one.imageDark], ["9/92/Cup_allmode.png", ""]);
  const none = parseTournamentPage('<img src="/commons/images/thumb/a/aa/Team.png/60px-Team.png" />');
  assert.deepEqual([none.image, none.imageDark], ["", ""]); // a team's logo further down is not the tournament's
});

test("a tournament's links, maps and neighbours are read from its infobox, and the neighbours get a page", async () => {
  const { parseTournamentPage } = await import("../lib/teaminfo.js");
  const { buildDirectory } = await import("../lib/directory.js");
  const title = (t) => `<div><div class="infobox-header wiki-backgroundcolor-light infobox-header-2">${t}</div></div>`;
  const html = '<div><div class="infobox-header wiki-backgroundcolor-light"><span class="infobox-buttons navigation-not-searchable">[<a href="/x">e</a>]</span>VALORANT Champions 2022</div></div>' + title("Links") + '<div><div class="infobox-center infobox-icons"><a href="https://valorantesports.com/"><i class="lp-icon lp-home"></i></a> <a href="https://play.toornament.com/x/1/"><i class="lp-icon lp-bracket"></i></a> <a href="https://drive.google.com/y"><i class="lp-icon lp-rules"></i></a> <a href="https://www.twitch.tv/z"><i class="lp-icon lp-twitch"></i></a></div></div>'
    + title("Maps") + '<div><div class="infobox-center"><span><a href="/valorant/Ascent" title="Ascent">Ascent</a></span>&#160;• <span><a href="/valorant/Pearl" title="Pearl">Pearl</a></span></div></div>'
    + title("Chronology") + '<div><div class="infobox-cell-2 infobox-text-left"><i class="fas fa-chevron-left"></i> <a href="/valorant/VCT/2021/Champions">Champions 2021</a></div><div class="infobox-cell-2 infobox-text-right"><a href="/valorant/VCL/2025/T%C3%BCrkiye/Stage_2">Stage 2</a> <i></i></div></div><div><div class="infobox-cell-2 infobox-text-left"><a href="/valorant/index.php?title=Cup&amp;action=edit&amp;redlink=1">Cup</a></div></div>'
    + '<div class="fo-nttax-infobox-adbox"></div><h2>Format</h2><a href="/valorant/Other">Other</a>';
  const t = parseTournamentPage(html);
  assert.deepEqual(t.links.map((l) => l.type), ["Website", "Bracket", "Rules", "Twitch"]);
  assert.equal(t.title, "VALORANT Champions 2022");
  assert.deepEqual(t.maps, ["Ascent", "Pearl"]);
  assert.deepEqual(t.chronology, { prev: [{ name: "Champions 2021", key: "VCT/2021/Champions" }, { name: "Cup", key: "" }], next: [{ name: "Stage 2", key: "VCL/2025/Türkiye/Stage_2" }] });
  const dir = buildDirectory({ tournamentInfo: { A: t } });
  assert.deepEqual(Object.keys(dir.tournaments), ["A", "VCT/2021/Champions", "VCL/2025/Türkiye/Stage_2"]);
  assert.equal(dir.tournaments.A.name, "VALORANT Champions 2022");
  assert.equal(dir.tournaments["VCL/2025/Türkiye/Stage_2"].name, "VCL 2025 Türkiye Stage 2");
  const none = parseTournamentPage("<p>nothing</p>");
  assert.deepEqual([none.links, none.maps, none.chronology], [[], [], { prev: [], next: [] }]);
});
