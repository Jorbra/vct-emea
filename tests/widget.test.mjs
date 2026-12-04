// The phone's home screen widget: its data and its Scriptable script.
import test from "node:test";
import assert from "node:assert/strict";
import { getState, openDb, setMatchTime, setMatchLive } from "../lib/db.js";
import { saveQualifierScore, setQualifierTeams } from "../lib/qactions.js";
import { allMatches } from "../lib/matchlist.js";
import { widgetData, whenText } from "../lib/widget.js";
import { widgetScript } from "../lib/widgetscript.js";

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

test("widget: the Scriptable script reads this site's address", () => {
  const s = widgetScript("https://vct.example/");
  assert.ok(s.includes('const API = "https://vct.example/api/widget";'));
  assert.ok(s.includes("refreshAfterDate"));
  assert.ok(s.includes("Script.setWidget"));
  assert.ok(s.includes("presentSmall") && s.includes("presentMedium"));
});
