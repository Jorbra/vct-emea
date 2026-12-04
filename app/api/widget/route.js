import { NextResponse } from "next/server";
import { getDb, getState } from "../../../lib/db.js";
import { normLang } from "../../../lib/i18n.js";
import { widgetData } from "../../../lib/widget.js";

export const dynamic = "force-dynamic";

// GET ?lang=: what the phone's home screen widget shows (Scriptable, see /widget). Public data, cached a minute.
export async function GET(req) {
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || u.host;
  const proto = req.headers.get("x-forwarded-proto") || u.protocol.replace(":", "");
  const lang = normLang(u.searchParams.get("lang") || "fr");
  const data = widgetData(getState(getDb()), { base: `${proto}://${host}`, lang });
  // the background drawn ahead (the server itself), so that it is ready when the phone asks for it a moment later
  const img = data.carte && data.carte.image;
  if (img) {
    const local = `http://127.0.0.1:${process.env.PORT || 3000}${new URL(img).pathname}${new URL(img).search}`;
    fetch(local, { signal: AbortSignal.timeout(20000) }).catch(() => {});
  }
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=60", "Access-Control-Allow-Origin": "*" },
  });
}
