// The Discord bot's own tables (bot_*) in a database of their own (bot.db, beside the site's on the server's disk), so the bot's
// many small writes (uses, anti-flood, members per day, tickets…) never touch the site's database, and the bot can be saved or
// reset apart. The site's connection sends each statement on a bot_ table to the bot's database; the rest stays where it was.
// The bot still reads the site's data (matches, teams, players) and writes the site's own tables (predictions, accounts) as before.
// The first time, the bot's tables are copied from the site's database; those old copies are left there, untouched.
import Database from "libsql";
import { harden } from "./db.js";

// a statement on a bot_ table: by the table's name after FROM, JOIN, INTO, UPDATE, TABLE or ON (an index), never by a text
// that only contains « bot_ » (the kv keys 'bot_settings', 'bot_server'… stay in the site's database)
const BOT_SQL = /\b(?:FROM|JOIN|INTO|UPDATE|TABLE(?:\s+IF\s+(?:NOT\s+)?EXISTS)?|ON)\s+["`[]?bot_\w+/i;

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

/** The site's connection, made to send the statements on bot_ tables to the bot's database (kept as db.botDb). */
export function splitBot(site, bot) {
  const moved = moveBotTables(site, bot);
  if (moved.length) console.log(`[bot-db] copied into bot.db: ${moved.join(", ")}`);
  const prepare = site.prepare;
  const exec = site.exec.bind(site);
  site.prepare = (sql) => (isBotSql(sql) ? bot.prepare(sql) : prepare(sql));
  site.exec = (sql) => (isBotSql(sql) ? bot.exec(sql) : exec(sql));
  site.botDb = bot;
  return site;
}
