import { NextResponse } from "next/server";
import { readingNow } from "../../../lib/reading.js";
import { isAdmin } from "../../../lib/session.js";

export const dynamic = "force-dynamic";

// GET: what the site is reading on Liquipedia and vlr.gg, and the last read that ended, for the editor's indicator. Editors only.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  return NextResponse.json({ now: Date.now(), ...readingNow() }, { headers: { "Cache-Control": "no-store" } });
}
