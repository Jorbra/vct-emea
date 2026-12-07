// Sources: the links an editor saves are read at once, and what was found comes back (with vlr.gg's stages to pick from).
import test from "node:test";
import assert from "node:assert/strict";
import { getDb } from "../lib/db.js";
import { saveSource } from "../lib/sources.js";
import { readItems } from "../lib/lpstore.js";
import { readSourcesNow, stagesOf } from "../lib/sourcesnow.js";

const item = (id, stage, done) => `<a href="/${id}/a-vs-b" class="wf-module-item match-item"><div class="match-item-vs-team-name"> <div class="text-of"> A${id} </div> </div><div class="match-item-vs-team-name"> <div class="text-of"> B${id} </div> </div>${done ? `<div class="ml mod-completed"></div>` : ""}<div class="match-item-event text-of"> <div class="match-item-event-series text-of"> Round 1 </div> ${stage} </div></a>`;
const page = [item(1, "Swiss Stage", true), item(2, "Swiss Stage", false), item(3, "Playoffs", false)].join("");

test("vlr.gg's stages, most matches first", () => {
  assert.deepEqual(stagesOf([{ stage: "Playoffs" }, { stage: "Swiss Stage" }, { stage: " Swiss Stage " }, { stage: "" }]), [{ stage: "Swiss Stage", matches: 2 }, { stage: "Playoffs", matches: 1 }]);
});

test("saving a vlr.gg link reads its list at once: the event's matches, and the stages to pick", async () => {
  const db = getDb();
  const asked = [];
  const fetcher = async (url) => { asked.push(url); return new Response(page, { status: 200 }); };
  assert.equal(saveSource(db, { event: "kickoff", vlr: "https://www.vlr.gg/event/4242/some-event" }).ok, true);
  let r = await readSourcesNow(db, "kickoff", { fetcher });
  assert.deepEqual(asked, ["https://www.vlr.gg/event/matches/4242/?series_id=all"]);
  assert.equal(r.vlr.matches, 3);
  assert.equal(r.vlr.done, 1);
  assert.deepEqual(r.vlr.stages.map((s) => s.stage), ["Swiss Stage", "Playoffs"]);
  assert.equal(r.toornament, null);
  assert.equal(readItems("vlr_event", db)["vlr:4242"].matches.length, 3);
  saveSource(db, { event: "kickoff", vlr: "4242", stage: "Playoffs" });
  r = await readSourcesNow(db, "kickoff", { fetcher });
  assert.equal(r.vlr.matches, 1);
  saveSource(db, { event: "kickoff", vlr: "" });
});

test("a link that leads nowhere says so", async () => {
  const db = getDb();
  saveSource(db, { event: "kickoff", vlr: "4243" });
  const r = await readSourcesNow(db, "kickoff", { fetcher: async () => new Response("", { status: 404 }) });
  assert.equal(r.vlr.error, "no such event on vlr.gg");
  saveSource(db, { event: "kickoff", vlr: "" });
});

test("MENA's Qualifier Playoffs: vlr.gg's semifinals are placed, then the scores fill the final", async () => {
  const { setRegionalTeam } = await import("../lib/ractions.js");
  const { getRegional } = await import("../lib/db.js");
  const { buildRegional } = await import("../lib/regional.js");
  const db = getDb();
  ["Team Alpha", "Bravo Esports", "Charlie", "Delta Gaming"].forEach((name, i) => assert.equal(setRegionalTeam(db, { event: "mena", slot: i + 1, name }).ok, true));
  const m = (id, series, a, b, sa, sb) => `<a href="/${id}/x-vs-y" class="wf-module-item match-item"><div class="match-item-vs-team-name"> <div class="text-of"> ${a} </div> </div><div class="match-item-vs-team-score"> ${sa ?? "–"} </div><div class="match-item-vs-team-name"> <div class="text-of"> ${b} </div> </div><div class="match-item-vs-team-score"> ${sb ?? "–"} </div>${sa != null ? `<div class="ml mod-completed"></div>` : ""}<div class="match-item-event text-of"> <div class="match-item-event-series text-of"> ${series} </div> Playoffs </div></a>`;
  // the final first, as vlr.gg may list it: it must not be taken for a semifinal
  const page = m(3, "Grand Final", "Alpha", "Delta", 3, 1) + m(1, "Semifinals", "Team Alpha", "Bravo", 2, 0) + m(2, "Semifinals", "Charlie", "Delta Gaming", 1, 2);
  saveSource(db, { event: "mena", vlr: "5151", stage: "Playoffs" });
  const r = await readSourcesNow(db, "mena", { fetcher: async () => new Response(page, { status: 200 }) });
  assert.equal(r.vlr.matches, 3);
  assert.ok(r.vlr.placed >= 5, `placed ${r.vlr.placed}`);
  const g = getRegional(db, "mena");
  const b = buildRegional(g.manual, g.scores, "mena");
  assert.deepEqual([b.byId.sf1.a, b.byId.sf1.b, b.byId.sf1.sa, b.byId.sf1.sb], [1, 2, 2, 0]);
  assert.deepEqual([b.byId.sf2.a, b.byId.sf2.b, b.byId.sf2.sa, b.byId.sf2.sb], [3, 4, 1, 2]);
  assert.deepEqual([b.byId.gf.a, b.byId.gf.b, b.byId.gf.sa, b.byId.gf.sb, b.byId.gf.winner], [1, 4, 3, 1, 1]);
  // read again: nothing more to do, nothing an editor set is changed
  assert.equal((await readSourcesNow(db, "mena", { fetcher: async () => new Response(page, { status: 200 }) })).vlr.placed, 0);
  saveSource(db, { event: "mena", vlr: "" });
});

test("Türkiye's Qualifier Playoffs: vlr.gg's GSL openings go in their group, and every score follows to the winner", async () => {
  const { setRegionalTeam } = await import("../lib/ractions.js");
  const { getRegional } = await import("../lib/db.js");
  const { buildRegional } = await import("../lib/regional.js");
  const db = getDb();
  const names = ["Echo", "Papa", "Foxtrot", "Bravo", "Mike", "Tango", "Alpha", "Golf"];
  names.forEach((name, i) => assert.equal(setRegionalTeam(db, { event: "tr", slot: i + 1, name }).ok, true));
  const rows = [
    ["Opening (A)", "Echo", "Mike", 2, 0], ["Opening (A)", "Foxtrot", "Tango", 0, 2], ["Opening (B)", "Papa", "Alpha", 2, 0], ["Opening (B)", "Bravo", "Golf", 1, 2],
    ["Winner's (A)", "Echo", "Tango", 2, 0], ["Winner's (B)", "Papa", "Golf", 0, 2], ["Elimination (A)", "Mike", "Foxtrot", 1, 2], ["Elimination (B)", "Alpha", "Bravo", 0, 2],
    ["Decider (A)", "Tango", "Foxtrot", 1, 2], ["Decider (B)", "Papa", "Bravo", 2, 1], ["Upper Semifinals", "Echo", "Papa", 2, 0], ["Upper Semifinals", "Golf", "Foxtrot", 2, 0],
    ["Upper Final", "Echo", "Golf", 0, 2], ["Lower Round 1", "Papa", "Foxtrot", 2, 0], ["Lower Final", "Echo", "Papa", 3, 1], ["Grand Final", "Golf", "Echo", 3, 0],
  ];
  const page = rows.map(([series, a, b, sa, sb], i) => `<a href="/${i + 1}/x-vs-y" class="wf-module-item match-item"><div class="match-item-vs-team-name"> <div class="text-of"> ${a} </div> </div><div class="match-item-vs-team-score"> ${sa} </div><div class="match-item-vs-team-name"> <div class="text-of"> ${b} </div> </div><div class="match-item-vs-team-score"> ${sb} </div><div class="ml mod-completed"></div><div class="match-item-event text-of"> <div class="match-item-event-series text-of"> ${series} </div> Playoffs </div></a>`).join("");
  saveSource(db, { event: "tr", vlr: "5252", stage: "Playoffs" });
  const r = await readSourcesNow(db, "tr", { fetcher: async () => new Response(page, { status: 200 }) });
  assert.equal(r.vlr.placed, 4 + 16);
  const g = getRegional(db, "tr");
  const b = buildRegional(g.manual, g.scores, "tr");
  assert.deepEqual([b.byId["ga-o1"].a, b.byId["ga-o1"].b, b.byId["gb-o2"].a, b.byId["gb-o2"].b], [1, 5, 4, 8]);
  assert.deepEqual(b.places.slice(0, 4), [8, 1, 2, 3]); // Golf, then Echo, Papa, Foxtrot
  saveSource(db, { event: "tr", vlr: "" });
});
