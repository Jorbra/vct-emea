// The phone's home screen widget: its data and its Scriptable script.
import test from "node:test";
import assert from "node:assert/strict";
import { getState, openDb, setMatchTime, setMatchLive } from "../lib/db.js";
import { saveQualifierScore, setQualifierTeams } from "../lib/qactions.js";
import { allMatches } from "../lib/matchlist.js";
import { widgetData, whenText, vctWidgetScript, shortName, fondColor } from "../lib/widget.js";

const DAY = 86400000;

test("widget: the live score, the next match and the latest result, in French", () => {
  const db = openDb(":memory:");
  setQualifierTeams(db, "meq1", Array.from({ length: 8 }, (_, i) => `T${i}`).join("\n"));
  const ms = allMatches(getState(db)).filter((m) => m.event === "meq1" && m.a && m.b && m.a.name && m.b.name);
  const now = Date.now();
  setMatchTime(db, { event: "meq1", id: ms[0].id, at: new Date(now - DAY).toISOString() });
  saveQualifierScore(db, { event: "meq1", id: ms[0].id, sa: 1, sb: 0 });
  setMatchTime(db, { event: "meq1", id: ms[1].id, at: new Date(now + 3600000).toISOString() });
  let d = widgetData(getState(db), { base: "https://x.test", now });
  assert.equal(d.site, "VCT EMEA");
  assert.deepEqual(d.lignes.map((l) => l.label), ["Prochain match", "Dernier résultat"]);
  assert.equal(d.lignes[0].valeur, `${ms[1].a.name} vs ${ms[1].b.name}`);
  assert.match(d.lignes[1].valeur, /1 : 0/);
  assert.equal(d.lien, `https://x.test/match/meq1/${ms[1].id}`);
  assert.ok(!Number.isNaN(Date.parse(d.maj)));
  setMatchTime(db, { event: "meq1", id: ms[2].id, at: new Date(now - 600000).toISOString() });
  setMatchLive(db, { event: "meq1", id: ms[2].id, live: true, a: 1, b: 0 });
  d = widgetData(getState(db), { base: "https://x.test", now });
  assert.equal(d.lignes[0].label, "En direct");
  assert.equal(d.lignes[0].live, true);
  assert.match(d.lignes[0].valeur, /1 : 0/);
  assert.equal(d.lien, `https://x.test/match/meq1/${ms[2].id}`);
  assert.equal(d.lignes.length, 3);
  // English when asked
  assert.equal(widgetData(getState(db), { lang: "en", now }).lignes[0].label, "Live");
  // nothing in the state: no line, no error
  assert.deepEqual(widgetData(getState(openDb(":memory:")), { now }).lignes.filter((l) => l.live), []);
});

test("widget: the time of a match, Paris time", () => {
  const now = Date.parse("2026-12-04T10:00:00Z");
  assert.equal(whenText("2026-12-04T17:00:00Z", "fr", now), "Aujourd'hui · 18:00");
  assert.equal(whenText("2026-12-05T17:00:00Z", "fr", now), "Demain · 18:00");
  assert.match(whenText("2026-12-08T17:00:00Z", "fr", now), /^mar\. 8 déc\. · 18:00$/);
});

test("widget: the shared Scriptable script reads this site's address", () => {
  const s = vctWidgetScript("https://vct.example/");
  assert.ok(s.includes('const SITE = "https://vct.example";'));
  assert.ok(s.includes('"/api/widget"'));
  assert.ok(s.includes('["#5c1320","#140508"]'));
  assert.ok(s.includes("presentLarge") && !s.includes("const CODE"));
  assert.ok(s.includes("refreshAfterDate"));
  assert.ok(s.includes("Script.setWidget"));
  assert.ok(s.includes("presentSmall") && s.includes("presentMedium"));
});

test("widget: the card, like an app's widget (tags, logos, day and time, latest result)", () => {
  const db = openDb(":memory:");
  setQualifierTeams(db, "meq1", Array.from({ length: 8 }, (_, i) => `T${i}`).join("\n"));
  const ms = allMatches(getState(db)).filter((m) => m.event === "meq1" && m.a && m.b && m.a.name && m.b.name);
  const now = Date.parse("2026-12-04T10:00:00Z");
  setMatchTime(db, { event: "meq1", id: ms[0].id, at: new Date(now - DAY).toISOString() });
  saveQualifierScore(db, { event: "meq1", id: ms[0].id, sa: 1, sb: 0 });
  // nothing coming: the latest result is the card
  let c = widgetData(getState(db), { base: "https://x.test", now }).carte;
  assert.equal(c.statut, "DERNIER RÉSULTAT");
  assert.equal(c.valeur, "1 – 0");
  assert.equal(c.basGauche, undefined);
  // the background drawn by the site for that match, dark under the text
  assert.equal(c.image, `https://x.test/api/widget/fond?e=meq1&id=${ms[0].id}`);
  assert.deepEqual(c.couleurs, ["#0b0c10", "#050608"]);
  // no address: no picture, the site's colours
  assert.deepEqual(widgetData(getState(db), { now }).carte.couleurs, ["#5c1320", "#140508"]);
  // a match tomorrow at 18:00 Paris time
  setMatchTime(db, { event: "meq1", id: ms[1].id, at: "2026-12-05T17:00:00Z" });
  c = widgetData(getState(db), { base: "https://x.test", now }).carte;
  assert.equal(c.surtitre, "VCT EMEA · ME QUALIFIER 1");
  assert.equal(c.statut, "PROCHAIN MATCH");
  assert.equal(c.grand, `${ms[1].a.name} vs ${ms[1].b.name}`);
  assert.equal(c.detail, "DEMAIN");
  assert.equal(c.valeur, "18:00");
  assert.equal(c.basGauche, `DERNIER : ${ms[0].a.name.toUpperCase()} 1–0 ${ms[0].b.name.toUpperCase()}`);
  assert.equal(c.logos.length, 2);
  assert.ok(c.sous);
  // during a match: the score, the red dot, and what comes next (its time from the real clock: the database lets a live mark
  // go once its match is long past)
  setMatchTime(db, { event: "meq1", id: ms[2].id, at: new Date(Date.now() - 600000).toISOString() });
  setMatchLive(db, { event: "meq1", id: ms[2].id, live: true, a: 1, b: 0 });
  c = widgetData(getState(db), { base: "https://x.test", now }).carte;
  assert.equal(c.statut, "EN DIRECT");
  assert.equal(c.statutLive, true);
  assert.equal(c.valeur, "1 – 0");
  assert.equal(c.basDroite.label, "ENSUITE");
  assert.equal(c.basDroite.valeur, `${ms[1].a.name} vs ${ms[1].b.name}`);
  // the map being played: its score in big, the series score beside its name
  const st = getState(db);
  st.live.meq1[ms[2].id].maps = [{ map: "Bind", a: 13, b: 8, done: true }, { map: "Lotus", a: 9, b: 3, done: false }, { map: "Haven", a: 0, b: 0, done: false }];
  const d = widgetData(st, { base: "https://x.test", now });
  assert.equal(d.carte.detail, "LOTUS · SÉRIE 1–0");
  assert.equal(d.carte.valeur, "9 – 3");
  assert.equal(d.carte.image, `https://x.test/api/widget/fond?e=meq1&id=${ms[2].id}&map=Lotus`);
  assert.match(d.lignes[0].detail, /^Lotus 9–3 · /);
  assert.equal(widgetData(st, { lang: "en", now }).carte.detail, "LOTUS · SERIES 1–0");
  // nothing at all: still a card
  assert.ok(widgetData(getState(openDb(":memory:")), { now }).carte.grand);
});

test("widget: a team's colour on the background", () => {
  assert.equal(fondColor(null, "#123"), "#123");
  assert.equal(fondColor({ mono: true, primary: [233, 233, 230] }, "#123"), "rgb(70, 74, 84)");
  // a dark red lifted, a bright yellow toned down
  assert.equal(fondColor({ primary: [80, 10, 20] }, "#123"), "rgb(190, 24, 48)");
  assert.equal(fondColor({ primary: [250, 220, 40] }, "#123"), "rgb(190, 167, 30)");
});

test("widget: short names on the card", () => {
  assert.equal(shortName({ name: "Fnatic", tag: "FNC" }), "FNC");
  assert.equal(shortName({ name: "Aurora Gaming", tag: "" }), "AG");
  assert.equal(shortName({ name: "Karmine", tag: "" }), "Karmine");
  assert.equal(shortName(null), "TBD");
});
