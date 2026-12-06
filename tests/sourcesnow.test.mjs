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
