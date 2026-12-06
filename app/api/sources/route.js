import { NextResponse } from "next/server";
import { getDb } from "../../../lib/db.js";
import { saveSource } from "../../../lib/sources.js";
import { saveItem, readItems } from "../../../lib/lpstore.js";
import { recordAction } from "../../../lib/undo.js";
import { readSourcesNow } from "../../../lib/sourcesnow.js";
import { badRequest, currentEditor, readBody, unauthorised } from "../../../lib/session.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST { event, toornament, vlr, stage, bracket, lp }: where an event's data comes from, as links. Read at once (what was found comes back as read).
export async function POST(req) {
  const me = await currentEditor();
  if (!me) return unauthorised();
  const b = await readBody(req);
  if (!b) return badRequest();
  const db = getDb();
  const event = String(b.event || "");
  const r = saveSource(db, { event, toornament: b.toornament, vlr: b.vlr, stage: b.stage, bracket: !!b.bracket, lp: b.lp, by: me.who || "" });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  // Toornament's next round reads the new tournament at once
  const meta = readItems("tsync_meta", db)[event];
  if (meta) saveItem("tsync_meta", event, { ...meta, hash: "", at: "" }, db);
  try { recordAction(db, `Sources of ${event}: Toornament ${r.source ? r.source.toornament || "default" : "default"}, vlr.gg ${r.source ? r.source.vlr || "default" : "default"}, Liquipedia ${r.source ? r.source.lp || "default" : "default"}`, me.who || ""); } catch { /* the history is a convenience */ }
  let read = null;
  try { read = await readSourcesNow(db, event); } catch (e) { console.log(`[sources] ${event}: ${e.message}`); }
  return NextResponse.json({ ok: true, source: r.source, read });
}
