// Every event of the site shows its own official logo, and the file is there.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { eventLogo } from "../lib/eventlogo.js";
import { EVENT_NAMES } from "../lib/paths.js";

test("each event has the logo of its region, kept on the site", () => {
  for (const event of Object.keys(EVENT_NAMES)) {
    assert.ok(fs.existsSync(new URL(`../public${eventLogo(event)}`, import.meta.url)), event);
  }
  assert.equal(eventLogo("kickoff"), "/brand/events/kickoff.png");
  for (const e of ["q1", "q2", "playoffs"]) assert.equal(eventLogo(e), "/brand/events/europe.png");
  for (const e of ["trq1", "trq2", "tr"]) assert.equal(eventLogo(e), "/brand/events/turkiye.png");
  for (const e of ["meq1", "meq2", "naq1", "naq2", "mena"]) assert.equal(eventLogo(e), "/brand/events/mena.png");
  assert.equal(eventLogo("gc"), "/brand/events/gc.png");
  assert.equal(eventLogo("toString"), "/brand/events/kickoff.png"); // not an event
});
