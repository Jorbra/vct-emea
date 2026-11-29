// The Discord bot's settings and small stores (bot_settings, bot_server, bot_pin, bot_roles, bot_threads…), in a table of its
// own, bot_kv, which lives in the bot's database (lib/botdb.js) beside its other tables, apart from the site's kv.
const ready = new WeakSet();

function ensure(db) {
  if (ready.has(db)) return;
  db.exec('CREATE TABLE IF NOT EXISTS bot_kv ("key" TEXT PRIMARY KEY, value TEXT NOT NULL)');
  ready.add(db);
}

/** The row of a key, as the site's kv gives it: { value } (the JSON text), or undefined. */
export function botKvRow(db, key) {
  ensure(db);
  return db.prepare("SELECT value FROM bot_kv WHERE key = ?").get(key);
}

/** A key's value, read from its JSON; the fallback when it is missing or unreadable. */
export function botKvGet(db, key, fallback) {
  const r = botKvRow(db, key);
  try { return r ? JSON.parse(r.value) : fallback; } catch { return fallback; }
}

/** Saves a key's text as it is (already JSON). */
export function botKvPut(db, key, text) {
  ensure(db);
  return db.prepare("INSERT INTO bot_kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(key, text);
}

/** Saves a key's value as JSON. */
export const botKvSet = (db, key, value) => botKvPut(db, key, JSON.stringify(value));

/** The bot's keys in the site's kv, from before they had a table of their own. */
export const BOT_KEYS = /^bot_/;
