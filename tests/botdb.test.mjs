// The Discord bot's tables in a database of their own (lib/botdb.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "libsql";
import { harden } from "../lib/db.js";
import { isBotSql, moveBotTables, splitBot } from "../lib/botdb.js";
import { exportCopy } from "../lib/backup.js";

const mem = () => harden(new Database(":memory:"), "BEGIN IMMEDIATE");

test("a statement goes to the bot's database by its table's name, never by a text that contains bot_", () => {
  for (const sql of [
    "SELECT * FROM bot_usage WHERE day = ?",
    "INSERT INTO bot_log (at, kind, text) VALUES (?, ?, ?)",
    "UPDATE bot_tickets SET claimed = ? WHERE thread = ?",
    "DELETE FROM bot_codes WHERE at < ?",
    "CREATE TABLE IF NOT EXISTS bot_users (hash TEXT PRIMARY KEY)",
    "CREATE INDEX IF NOT EXISTS bot_sanctions_user ON bot_sanctions (guild, user)",
    "SELECT COUNT(*) AS n FROM \"bot_follows\"",
  ]) assert.equal(isBotSql(sql), true, sql);
  for (const sql of [
    "SELECT value FROM kv WHERE key = 'bot_settings'",
    "INSERT INTO kv (key, value) VALUES ('bot_server', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    "UPDATE accounts SET discord = ? WHERE name = ?",
    "BEGIN IMMEDIATE",
  ]) assert.equal(isBotSql(sql), false, sql);
});

test("the bot's tables are copied once, rows and indexes, and the site's copies are left as they were", () => {
  const site = mem();
  site.exec("CREATE TABLE bot_log (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL); CREATE INDEX bot_log_text ON bot_log (text); CREATE TABLE teams (slug TEXT)");
  site.prepare("INSERT INTO bot_log (text) VALUES (?), (?)").run("a", "b");
  site.prepare("INSERT INTO teams (slug) VALUES ('vit')").run();
  const bot = mem();
  assert.deepEqual(moveBotTables(site, bot), ["bot_log"]);
  assert.deepEqual(bot.prepare("SELECT text FROM bot_log ORDER BY id").all().map((r) => r.text), ["a", "b"]);
  assert.ok(bot.prepare("SELECT 1 FROM sqlite_master WHERE name = 'bot_log_text'").get());
  assert.equal(bot.prepare("SELECT 1 FROM sqlite_master WHERE name = 'teams'").get(), undefined);
  assert.equal(site.prepare("SELECT COUNT(*) AS n FROM bot_log").get().n, 2, "the site's copy stays");
  // the next number is not one already given, even after a deletion
  site.prepare("DELETE FROM bot_log WHERE text = 'b'").run();
  const bot2 = mem();
  moveBotTables(site, bot2);
  bot2.prepare("INSERT INTO bot_log (text) VALUES ('c')").run();
  assert.equal(bot2.prepare("SELECT id FROM bot_log WHERE text = 'c'").get().id, 3);
  // a second start copies nothing again (no doubled rows)
  site.prepare("INSERT INTO bot_log (text) VALUES ('late')").run();
  assert.deepEqual(moveBotTables(site, bot), []);
  assert.equal(bot.prepare("SELECT COUNT(*) AS n FROM bot_log").get().n, 2);
});

test("after the split, the bot's statements reach the bot's database and the rest the site's; a new bot table is made there", () => {
  const site = mem();
  site.exec("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE bot_usage (day TEXT, n INTEGER)");
  const bot = mem();
  splitBot(site, bot);
  site.exec("CREATE TABLE IF NOT EXISTS bot_memos (id INTEGER PRIMARY KEY, text TEXT)");
  site.prepare("INSERT INTO bot_memos (text) VALUES (?)").run("hi");
  site.prepare("INSERT INTO bot_usage (day, n) VALUES (?, ?)").run("2026-11-29", 3);
  site.prepare("INSERT INTO kv (key, value) VALUES ('bot_settings', '{}')").run();
  assert.equal(bot.prepare("SELECT text FROM bot_memos").get().text, "hi");
  assert.equal(bot.prepare("SELECT n FROM bot_usage").get().n, 3);
  assert.equal(site.prepare("SELECT n FROM bot_usage").get().n, 3, "read back through the site's connection");
  assert.equal(site.botDb, bot);
  assert.ok(site.prepare("SELECT value FROM kv WHERE key = 'bot_settings'").get());
  assert.equal(bot.prepare("SELECT 1 FROM sqlite_master WHERE name = 'kv'").get(), undefined, "kv stays in the site's database");
  // a transaction on the site still works (its BEGIN is not a bot statement)
  site.transaction(() => site.prepare("INSERT INTO kv (key, value) VALUES ('x', '1')").run())();
  assert.ok(site.prepare("SELECT 1 FROM kv WHERE key = 'x'").get());
});

test("a copy of the database takes the bot's tables from the bot's database", () => {
  const site = mem();
  site.exec("CREATE TABLE teams (slug TEXT); CREATE TABLE bot_log (text TEXT)");
  site.prepare("INSERT INTO bot_log (text) VALUES ('old')").run();
  const bot = mem();
  splitBot(site, bot);
  site.prepare("INSERT INTO bot_log (text) VALUES ('new')").run();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "botdb-"));
  const file = path.join(dir, "copy.db");
  exportCopy(site, file);
  const out = new Database(file, { readonly: true });
  assert.deepEqual(out.prepare("SELECT text FROM bot_log").all().map((r) => r.text), ["old", "new"]);
  assert.ok(out.prepare("SELECT 1 FROM sqlite_master WHERE name = 'teams'").get());
  assert.equal(out.prepare("SELECT 1 FROM sqlite_master WHERE name = 'bot_moved'").get(), undefined);
  out.close();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows may still hold the file */ }
});
