// The steps of the 2027 season: who is sent where, the Liquipedia pages recognised, the months, and what an editor may save.
import test from "node:test";
import assert from "node:assert/strict";
import { MOVES, STEPS, between, buildSeason, inMonth, joinMatches, nextSteps, placeRange, season27Pages, slimSteps, stepAt, stepHref, stepOf, timedMatches } from "../lib/season27.js";
import { pagesDue } from "../lib/season27db.js";
import { S1_MOVES } from "../lib/stage1.js";
import { GC_MOVES } from "../lib/gcseason.js";

const order = (p, n = 16) => Array.from({ length: n }, (_, i) => `${p}${i + 1}`);
const partners = order("Partner", 8);

test("Stage 1: however many partner teams go to the Masters, every step is full and nobody is there twice", () => {
  for (let k = 0; k <= 3; k++) {
    const masters = [...partners.slice(0, k), ...order("Open", 3 - k)];
    const saved = { "e-p1": { add: ["Wild1", "Wild2", "Wild3", "Gamechanger"] } };
    for (const n of [1, 2, 3, 4, 5, 6]) saved[`e-q${n}`] = { order: order(`Q${n}x`, 8) };
    const kickoff = { masters, partners };
    // each step's result is its own teams, in their order
    for (const id of ["e-pi", "e-p1", "e-p2"]) {
      const s = buildSeason({ saved, kickoff });
      assert.equal(s[id].teams.length, 16, `k=${k} ${id}`);
      assert.equal(new Set(s[id].teams.map((t) => t.name)).size, 16);
      saved[id] = { ...(saved[id] || {}), order: s[id].teams.map((t) => t.name) };
    }
    const s = buildSeason({ saved, kickoff });
    assert.equal(s["e-masters"].teams.length, 3);
    assert.equal(s["e-p2"].teams.filter((t) => t.from === "e-masters").length, k);
    assert.equal(s["e-cup"].teams.length, 7); // the eighth is not settled by what was announced
  }
});

test("while the Kickoff is not over, only what does not depend on it is sent on", () => {
  const saved = { "e-q1": { order: order("A") }, "e-q3": { order: order("C") } };
  const s = buildSeason({ saved, kickoff: { masters: [], partners } });
  assert.deepEqual(s["e-pi"].teams.map((t) => t.name), ["A1", "A2", "A3", "A4"]);
});

test("Game Changers: from the Kickoff to the championship, every step is full", () => {
  const saved = { "g-kick": { add: order("K", 7) }, "g-g1": { add: ["Gcc1", "Gcc2", "Gcc3"] } };
  const play = (id) => { const t = buildSeason({ saved })[id].teams.map((x) => x.name); saved[id] = { ...(saved[id] || {}), order: t }; return t; };
  for (let i = 1; i <= 5; i++) saved[`g-c${i}`] = { order: [`Cup${i}`] };
  saved["g-r1"] = { order: ["North", "South"] };
  assert.equal(play("g-g1").length, 10);
  assert.equal(play("g-pi1").length, 10); // 6 + 2 cups + 2 regions
  assert.equal(play("g-po1").length, 8);
  assert.equal(play("g-g2").length, 10);
  play("g-pi2");
  assert.equal(play("g-po2").length, 8);
  assert.equal(buildSeason({ saved })["g-gcc"].teams.length, 1);
});

test("a shared place cut in two sends nobody rather than the wrong team", () => {
  assert.deepEqual(placeRange("3rd-4th"), [3, 4]);
  assert.deepEqual(placeRange("1st"), [1, 1]);
  assert.equal(placeRange("DNP"), null);
  const r = [{ name: "A", lo: 1, hi: 1 }, { name: "B", lo: 2, hi: 2 }, { name: "C", lo: 3, hi: 4 }, { name: "D", lo: 3, hi: 4 }];
  assert.deepEqual(between(r, [1, 3]), ["A", "B"]);
  assert.deepEqual(between(r, [1, 4]), ["A", "B", "C", "D"]);
});

test("a step takes its teams and places from its Liquipedia page; an editor's words win", () => {
  const page = { start: "2027-02-10", end: "2027-02-14", participants: [{ team: "Alpha" }, { team: "Beta" }, { team: "TBD" }], placements: [{ place: "1st", team: "Alpha" }, { place: "2nd", team: "Beta" }], matches: [{ stage: "Final", a: "Alpha", b: "Beta", sa: 2, sb: 0, done: true, at: "2027-02-14T16:00:00Z", games: [], veto: [] }] };
  const read = { "g-c1": { pages: [page] } };
  let s = buildSeason({ read, now: Date.parse("2027-02-20") });
  assert.deepEqual(s["g-c1"].teams.map((t) => t.name), ["Alpha", "Beta"]);
  assert.equal(s["g-c1"].status, "over");
  assert.deepEqual(s["g-pi1"].teams.map((t) => [t.name, t.from]), [["Alpha", "g-c1"]]);
  s = buildSeason({ read, saved: { "g-c1": { order: ["Beta"] }, "g-pi1": { out: ["Beta"], add: ["Gamma"] } } });
  assert.deepEqual(s["g-pi1"].teams.map((t) => t.name), ["Gamma"]);
  assert.equal(timedMatches(s)[0].win, "a");
});

test("vlr.gg's result fills Liquipedia's match whichever side each team is on", () => {
  const lp = [{ stage: "SF", a: "Alpha Esports", b: "Beta", sa: null, sb: null, done: false, games: [], veto: [] }];
  const [m] = joinMatches(lp, [{ path: "/1/x", a: "Beta", b: "Alpha", sa: 0, sb: 2, done: true }], []);
  assert.deepEqual([m.sa, m.sb, m.done], [2, 0, true]);
});

test("the pages are recognised by their exact names; the others are left to the editor", () => {
  const { steps, others } = season27Pages(["VCT/2027/EMEA/Cup 1", "VCT/2027/EMEA/Kickoff", "VCT/2027/EMEA/Kickoff/Europe", "VCT/2027/Game Changers/EMEA/Kickoff", "VCT/2027/Game Changers/EMEA/Stage 1", "VCT/2027/Game Changers/EMEA/Stage 1/Group Stage", "VCT/2027/Game Changers/EMEA/Cash Cup/March", "VCT/2027/Game Changers/EMEA/Italy/Split 1", "VCT/2027/Game Changers/EMEA/Spain/Split 1", "VCT/2027/EMEA/Cup 1/Something"]);
  assert.deepEqual(steps, { "e-cup": ["VCT/2027/EMEA/Cup_1"], "g-kick": ["VCT/2027/Game_Changers/EMEA/Kickoff"], "g-g1": ["VCT/2027/Game_Changers/EMEA/Stage_1/Group_Stage"], "g-po1": ["VCT/2027/Game_Changers/EMEA/Stage_1"], "g-c2": ["VCT/2027/Game_Changers/EMEA/Cash_Cup/March"], "g-r1": ["VCT/2027/Game_Changers/EMEA/Italy/Split_1", "VCT/2027/Game_Changers/EMEA/Spain/Split_1"] });
  assert.deepEqual(others, ["VCT/2027/EMEA/Cup_1/Something"]);
  assert.equal(season27Pages(["VCT/2027/EMEA/Cup 1"], { "e-cup": { lp: ["X"] } }).steps["e-cup"], undefined);
});

test("the same numbers as the two announced diagrams", () => {
  const S = (id) => (id === "kick" ? "kickoff" : "e-" + id);
  for (const m of S1_MOVES) {
    const mine = MOVES.find((x) => x.to === "e-" + m.to && (m.source ? x.source === m.source : m.from === "masters" ? x.via === "e-masters" : x.from === S(m.from)));
    assert.ok(mine, JSON.stringify(m));
    if (m.to !== "masters") assert.deepEqual(mine.n, m.n); // the arrow counts partner teams only, the page shows the three of them
  }
  for (const m of GC_MOVES) {
    const mine = MOVES.find((x) => x.to === "g-" + m.to && (m.source ? x.source === m.source : x.from === "g-" + m.from));
    assert.ok(mine, JSON.stringify(m));
    if (!m.each) assert.deepEqual(mine.n, [m.n, m.n]);
  }
});

test("addresses, months and what comes next", () => {
  assert.equal(new Set(STEPS.map(stepHref)).size, STEPS.length);
  for (const s of STEPS) assert.equal(stepAt(s.circuit, s.slug).id, s.id);
  assert.ok(inMonth(stepOf("g-g1"), 2027, 2)); assert.ok(!inMonth(stepOf("g-g1"), 2026, 2));
  assert.ok(inMonth({ ...stepOf("g-g1"), start: "2027-03-30", end: "2027-04-02" }, 2027, 3));
  const list = nextSteps(slimSteps(buildSeason()), Date.parse("2026-12-17"));
  assert.ok(list.length > 0 && list.every((s) => s.month[0] <= 1));
  assert.deepEqual(nextSteps(slimSteps(buildSeason()), Date.parse("2028-02-01")), []);
});

test("a page never read is asked for first; one read lately is left alone", () => {
  const steps = buildSeason(); const now = Date.parse("2027-02-01");
  const pages = Object.fromEntries(STEPS.map((s) => [s.id, []])); pages["g-kick"] = ["A"]; pages["g-c1"] = ["B"];
  assert.deepEqual(pagesDue(steps, pages, { B: { fetched: new Date(now - 3600000).toISOString() } }, now), [{ page: "A", first: true }]);
});

test("the steps whose page already existed open it, and take no second place on the calendar and the home page", async () => {
  const { STEPS: all, buildSeason: build, slimSteps: slim, stepHref: href, stepOf: of } = await import("../lib/season27.js");
  const { parsePath } = await import("../lib/paths.js").then((m) => ({ parsePath: m.parsePath }));
  assert.deepEqual(["e-q1", "e-q2", "e-pi"].map((id) => href(of(id))), ["/vctemea/eu/qualifier-1/overview", "/vctemea/eu/qualifier-2/overview", "/vctemea/eu/playoff/overview"]);
  assert.equal(href(of("e-q3")), "/saison/2027/emea/qualifier-3");
  if (parsePath) for (const id of ["e-q1", "e-q2", "e-pi"]) assert.ok(parsePath(href(of(id))));
  const short = slim(build());
  assert.equal(short.length, all.length - 3);
  assert.ok(short.every((s) => !["e-q1", "e-q2", "e-pi"].includes(s.id)));
});

test("the EMEA Kickoff shows in each of its months, with exact dates or months only", async () => {
  const { kickoffInMonth: at } = await import("../lib/season27.js");
  const months = (k) => [0, 1, 2].filter((m) => at(k, 2027, m));
  assert.deepEqual(months({ start: "2027-01", end: "2027-02" }), [0, 1]);
  assert.deepEqual(months({ start: "2027-01-14", end: "2027-01-31" }), [0]);
  assert.deepEqual(months({ start: "2027-02-01" }), [1]);
  assert.deepEqual(months({ start: "", end: "" }), []);
  assert.equal(at({ start: "2026-12", end: "2027-01" }, 2026, 11), true);
});
