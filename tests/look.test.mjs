// The look of the site kept in the visitor's account (lib/look.js).
import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../lib/db.js";
import { readAccount, saveAccount, signUp } from "../lib/accounts.js";
import { cleanLook, followPlan, mergeLook } from "../lib/look.js";

const plain = { colours: "|", bgfx: "", font: "", textsize: "", density: "" };

test("only settings and values the site knows are kept", () => {
  assert.deepEqual(cleanLook({ colours: "ocean|red", bgfx: "vagues", font: "", density: "compact", evil: "x" }), { colours: "ocean|red", bgfx: "vagues", font: "", density: "compact" });
  assert.deepEqual(cleanLook({ colours: "ocean|red|x", bgfx: "<script>", font: 3, textsize: "enorme" }), {});
  assert.deepEqual([cleanLook(null), cleanLook("x"), cleanLook({ colours: "nope|" })], [{}, {}, {}]);
});

test("the first meeting: a device gives what the account lacks, fills what it never chose, and keeps its own settings", () => {
  const first = followPlan(undefined, { ...plain, colours: "ocean|", bgfx: "vagues" });
  assert.deepEqual([first.had, first.show, first.chosen], [{ colours: "ocean|", bgfx: "vagues" }, {}, {}]);
  const look = mergeLook(undefined, first, 100);
  assert.deepEqual(look, { colours: ["ocean|", 0], bgfx: ["vagues", 0] });
  // another device, with its own colours and no background chosen
  const second = followPlan(look, { ...plain, colours: "rubis|" });
  assert.deepEqual([second.had, second.show], [{}, { bgfx: "vagues" }]);
  // the next pages change nothing more
  assert.deepEqual(followPlan(look, { ...plain, colours: "rubis|", bgfx: "vagues" }, second.marks).show, {});
});

test("a choice made signed in goes to every device, also back to the site's own; the latest wins", () => {
  let look = mergeLook({ colours: ["ocean|", 0] }, { chosen: { colours: "foret|red" } }, 100);
  const b = followPlan(look, { ...plain, colours: "rubis|" }, { colours: 0 });
  assert.deepEqual([b.show, b.marks.colours], [{ colours: "foret|red" }, 100]);
  look = mergeLook(look, { chosen: { colours: "|" } }, 90); // a clock that went back: still later than the one before
  assert.deepEqual(look.colours, ["|", 101]);
  assert.deepEqual(followPlan(look, { ...plain, colours: "foret|red" }, b.marks).show, { colours: "|" });
  // what a device had before never replaces a choice
  assert.deepEqual(mergeLook(look, { had: { colours: "rose|" } }, 200).colours, ["|", 101]);
});

test("a choice the account did not get (offline) is sent again, not undone", () => {
  const p = followPlan({ bgfx: ["aurore", 50] }, { ...plain, bgfx: "grille" }, { bgfx: "new" });
  assert.deepEqual([p.show, p.chosen], [{}, { bgfx: "grille" }]);
});

test("the account keeps the look beside its other settings, and only through its own door", () => {
  const db = openDb(":memory:");
  signUp(db, { name: "Testeur", password: "motdepasse1", prefs: { theme: "dark", look: { bgfx: ["x", 1] } } });
  const r = saveAccount(db, "Testeur", { look: { chosen: { bgfx: "vagues", font: "<b>" } } }, 100);
  assert.deepEqual(r.look, { bgfx: ["vagues", 100] });
  saveAccount(db, "Testeur", { prefs: { lang: "fr", look: {} } });
  assert.deepEqual(readAccount(db, "Testeur").prefs, { theme: "dark", look: { bgfx: ["vagues", 100] }, lang: "fr" });
});
