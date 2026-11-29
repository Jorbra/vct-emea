import { test } from "node:test";
import assert from "node:assert/strict";
import Database from "libsql";
import { agentKit, agentKitIfDue, fromApi, shortText } from "../lib/agentkit.js";

const kvDb = () => { const db = new Database(":memory:"); db.exec("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)"); return db; };

test("short text: no keys to press, one sentence or two, 140 characters at most", () => {
  const t = shortText("EQUIP <whitebold>Mosh</>. FIRE to throw. On landing, create a zone that deals low <debuffred>damage</> over time.\r\n\r\nReverts to a <whitebold>Globule</>.");
  assert.equal(t, "On landing, create a zone that deals low damage over time. Reverts to a Globule.");
  assert.equal(shortText("ÉQUIPEZ-vous de Brasier. TIREZ pour envoyer un mur de feu qui bloque la vision."), "Envoyer un mur de feu qui bloque la vision.");
  assert.ok(shortText("x ".repeat(200)).length <= 140);
  assert.match(shortText("Lancez INSTANTANÉMENT un nuage."), /instantanément/);
});

test("every agent of the repository's copy has its four abilities, by role", () => {
  const list = agentKit(kvDb());
  assert.ok(list.length >= 25);
  for (const a of list) assert.deepEqual(a.abilities.map((x) => x.slot), ["Grenade", "Ability1", "Ability2", "Ultimate"], a.key);
  const roles = list.map((a) => a.role);
  assert.equal(roles[0], "Duelist");
  assert.ok(list.every((a) => a.abilities.every((x) => x.fr.short && x.en.short)));
});

const api = (lang) => [{ uuid: "u1", displayName: "Nova", isPlayableCharacter: true, role: { displayName: lang === "fr" ? "Duelliste" : "Duelist" }, displayIcon: "i.png", backgroundGradientColors: ["ff0000ff"],
  abilities: ["Grenade", "Ability1", "Ability2", "Ultimate", "Passive"].map((slot) => ({ slot, displayName: `${slot} ${lang}`, description: `Does ${slot} things ${lang}.`, displayIcon: `${slot}.png` })) }];

test("valorant-api.com's agents made into the kept form, passive left out, English role", () => {
  const k = fromApi(api("en"), api("fr"));
  assert.equal(k.nova.role, "Duelist");
  assert.equal(k.nova.abilities.length, 4);
  assert.equal(k.nova.abilities[0].fr.name, "Grenade fr");
});

test("read again once a day; a new agent shows; a failed read keeps the copy and waits an hour", async () => {
  const db = kvDb();
  const many = Array.from({ length: 12 }, (_, i) => ({ ...api("en")[0], uuid: `u${i}`, displayName: i ? `Agent${String.fromCharCode(97 + i)}` : "Nova" }));
  let calls = 0;
  const ok = async (url) => { calls++; return { ok: true, json: async () => ({ data: url.endsWith("fr-FR") ? many : many }) }; };
  assert.equal(await agentKitIfDue(1000, { db, fetcher: ok }), true);
  assert.equal(calls, 2);
  assert.ok(agentKit(db).some((a) => a.key === "nova"));
  assert.equal(await agentKitIfDue(1000 + 3600e3, { db, fetcher: ok }), false);
  assert.equal(calls, 2);
  const bad = async () => ({ ok: false, status: 503 });
  assert.equal(await agentKitIfDue(1000 + 25 * 3600e3, { db, fetcher: bad }), false);
  assert.ok(agentKit(db).some((a) => a.key === "nova"), "the kept copy stays");
  assert.equal(await agentKitIfDue(1000 + 25.5 * 3600e3, { db, fetcher: ok }), false, "waits an hour after a failure");
  assert.equal(await agentKitIfDue(1000 + 26.1 * 3600e3, { db, fetcher: ok }), true);
});
