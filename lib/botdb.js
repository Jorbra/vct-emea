// The Discord bot's own tables (bot_*) in a database of their own (bot.db, beside the site's on the server's disk), so the bot's
// many small writes (uses, anti-flood, members per day, tickets…) never touch the site's database, and the bot can be saved or
// reset apart. The site's connection sends each statement on a bot_ table to the bot's database; the rest stays where it was.
// The bot still reads the site's data (matches, teams, players) and writes the site's own tables (predictions, accounts) as before.
// The first time, the bot's tables and its keys in kv are copied from the site's database; then, once they are all in the
// bot's, they are taken out of the site's (after a copy of it in sauvegardes/), so each database holds only its own data.
import fs from "node:fs";
import path from "node:path";
import Database from "libsql";
import { harden } from "./db.js";

// a statement on a bot_ table: by the table's name after FROM, JOIN, INTO, UPDATE, TABLE or ON (an index), never by a text
// that only contains « bot_ » (the bot's settings have their own table, bot_kv: lib/botkv.js)
// (and a PRAGMA on one: PRAGMA table_info(bot_tickets), to see its columns)
const BOT_SQL = /\b(?:FROM|JOIN|INTO|UPDATE|TABLE(?:\s+IF\s+(?:NOT\s+)?EXISTS)?|ON)\s+["`[]?bot_\w+|\bPRAGMA\s+\w+\s*\(\s*["'`[]?bot_\w+/i;

/** Whether a statement is on one of the bot's tables. Pure. */
export const isBotSql = (sql) => BOT_SQL.test(String(sql || ""));

/** Opens the bot's database (a file on the disk), as the site's: one writer at a time, waiting rather than failing. */
export function openBotDb(file) {
  const db = harden(new Database(file), "BEGIN IMMEDIATE");
  db.pragma("busy_timeout = 10000");
  db.pragma("journal_mode = WAL");
  return db;
}

/** Copies the bot's tables (rows, indexes) from the site's database into the bot's, once each: the ones copied are noted in
 * bot_moved. The site's copies are left as they are. Returns the names copied this time. */
export function moveBotTables(site, bot, now = new Date()) {
  bot.exec("CREATE TABLE IF NOT EXISTS bot_moved (name TEXT PRIMARY KEY, n INTEGER NOT NULL, at TEXT NOT NULL)");
  const things = site.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND tbl_name LIKE 'bot\\_%' ESCAPE '\\'").all();
  const done = [];
  for (const t of things.filter((x) => x.type === "table" && x.name !== "bot_moved")) {
    bot.transaction(() => {
      // another process (the background task) may have copied it a moment ago
      if (bot.prepare("SELECT 1 FROM bot_moved WHERE name = ?").get(t.name)) return;
      const has = bot.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t.name);
      if (!has) bot.exec(t.sql);
      const cols = site.prepare(`PRAGMA table_info("${t.name}")`).all().map((c) => c.name);
      const rows = site.prepare(`SELECT * FROM "${t.name}"`).all();
      if (rows.length && !(has && bot.prepare(`SELECT 1 FROM "${t.name}" LIMIT 1`).get())) {
        const put = bot.prepare(`INSERT OR IGNORE INTO "${t.name}" (${cols.map((c) => `"${c}"`).join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
        for (const r of rows) put.run(...cols.map((c) => (r[c] === undefined ? null : r[c])));
      }
      // the numbers already given (a sanction's case number…) are never given again
      const seq = site.prepare("SELECT 1 FROM sqlite_master WHERE name = 'sqlite_sequence'").get() && site.prepare("SELECT seq FROM sqlite_sequence WHERE name = ?").get(t.name);
      if (seq && bot.prepare("SELECT 1 FROM sqlite_master WHERE name = 'sqlite_sequence'").get()) {
        const cur = bot.prepare("SELECT seq FROM sqlite_sequence WHERE name = ?").get(t.name);
        if (!cur) bot.prepare("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)").run(t.name, seq.seq);
        else if (cur.seq < seq.seq) bot.prepare("UPDATE sqlite_sequence SET seq = ? WHERE name = ?").run(seq.seq, t.name);
      }
      for (const i of things.filter((x) => x.type === "index" && x.tbl_name === t.name)) {
        bot.exec(i.sql.replace(/^CREATE\s+(UNIQUE\s+)?INDEX\s+(?!IF\s)/i, (m, u) => `CREATE ${u || ""}INDEX IF NOT EXISTS `));
      }
      bot.prepare("INSERT INTO bot_moved (name, n, at) VALUES (?, ?, ?)").run(t.name, rows.length, now.toISOString());
      done.push(t.name);
    })();
  }
  return done;
}

/** The bot's keys in the site's kv (bot_settings, bot_server, bot_pin…) copied into bot_kv, in the bot's database: a key it
 * already has is kept (it is the newer one). Returns the keys copied. */
export function moveBotKeys(site, bot) {
  if (!site.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'kv'").get()) return [];
  const rows = site.prepare("SELECT key, value FROM kv WHERE key LIKE 'bot\\_%' ESCAPE '\\'").all();
  if (!rows.length) return [];
  bot.exec('CREATE TABLE IF NOT EXISTS bot_kv ("key" TEXT PRIMARY KEY, value TEXT NOT NULL)');
  const put = bot.prepare("INSERT OR IGNORE INTO bot_kv (key, value) VALUES (?, ?)");
  bot.transaction(() => rows.forEach((r) => put.run(r.key, r.value)))();
  return rows.map((r) => r.key);
}

/** Takes the bot's data out of the site's database, once it is all in the bot's: its old tables (with their indexes) and its
 * keys in kv. A copy of the site's database is made first (backup, when given) and nothing is removed if it fails. The undo
 * of the editor does not see it (it is not an editor's change). Returns { tables, keys } removed, or null when not done. */
export function dropSiteCopies(site, bot, { backup = "" } = {}) {
  const tables = site.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'bot\\_%' ESCAPE '\\'").all().map((r) => r.name);
  const hasKv = !!site.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'kv'").get();
  const keys = hasKv ? site.prepare("SELECT key FROM kv WHERE key LIKE 'bot\\_%' ESCAPE '\\'").all().map((r) => r.key) : [];
  if (!tables.length && !keys.length) return { tables: [], keys: [] };
  // every table must be in the bot's database, and every key in bot_kv
  for (const t of tables) {
    if (!bot.prepare("SELECT 1 FROM bot_moved WHERE name = ?").get(t)) return null;
    if (!bot.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t)) return null;
  }
  if (keys.length) {
    if (!bot.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'bot_kv'").get()) return null;
    for (const k of keys) if (!bot.prepare("SELECT 1 FROM bot_kv WHERE key = ?").get(k)) return null;
  }
  if (backup) {
    try {
      fs.mkdirSync(path.dirname(backup), { recursive: true });
      if (!fs.existsSync(backup)) site.exec(`VACUUM INTO '${backup.replace(/\\/g, "/").replace(/'/g, "''")}'`);
      if (!(fs.statSync(backup).size > 0)) return null;
    } catch (e) {
      console.log(`[bot-db] no copy of the site's database, nothing removed: ${e.message}`);
      return null;
    }
  }
  const undo = site.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'undostate'").get();
  site.transaction(() => {
    const off = undo ? site.prepare("SELECT off FROM undostate").get() : null;
    if (off) site.prepare("UPDATE undostate SET off = 1").run();
    for (const t of tables) site.exec(`DROP TABLE IF EXISTS "${t}"`);
    if (keys.length) site.prepare("DELETE FROM kv WHERE key LIKE 'bot\\_%' ESCAPE '\\'").run();
    if (off) site.prepare("UPDATE undostate SET off = ?").run(off.off);
  })();
  return { tables, keys };
}

/** The site's connection, made to send the statements on bot_ tables to the bot's database (kept as db.botDb). Before that:
 * the bot's tables and keys copied into the bot's database, then taken out of the site's (after a copy of it: backup). */
export function splitBot(site, bot, { backup = "" } = {}) {
  const moved = moveBotTables(site, bot);
  if (moved.length) console.log(`[bot-db] copied into bot.db: ${moved.join(", ")}`);
  const keys = moveBotKeys(site, bot);
  if (keys.length) console.log(`[bot-db] keys copied into bot.db: ${keys.join(", ")}`);
  const gone = dropSiteCopies(site, bot, { backup });
  if (gone && (gone.tables.length || gone.keys.length)) console.log(`[bot-db] taken out of the site's database: ${gone.tables.length} tables, ${gone.keys.length} keys`);
  const prepare = site.prepare;
  const exec = site.exec.bind(site);
  site.prepare = (sql) => (isBotSql(sql) ? bot.prepare(sql) : prepare(sql));
  site.exec = (sql) => (isBotSql(sql) ? bot.exec(sql) : exec(sql));
  site.botDb = bot;
  return site;
}
