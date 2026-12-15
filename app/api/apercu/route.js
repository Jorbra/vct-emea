import { NextResponse } from "next/server";
import { getDb } from "../../../lib/db.js";
import { APERCU, publicApercu, setApercu, setManyApercu } from "../../../lib/apercu.js";
import { badRequest, currentEditor, readBody, reply, unauthorised } from "../../../lib/session.js";

export const dynamic = "force-dynamic";

// GET: the new things in preview and whether each is open to everyone (editors only).
export async function GET() {
  if (!(await currentEditor())) return unauthorised();
  const open = publicApercu(getDb());
  return NextResponse.json({ list: Object.entries(APERCU).map(([name, x]) => ({ name, ...x, public: open[name] })) });
}

// POST { name, public } or { names: [...], public }: opens new things to everyone, or puts them back in preview. The main account only.
export async function POST(req) {
  const me = await currentEditor();
  if (!me || me.who) return unauthorised();
  const b = await readBody(req);
  if (!b) return badRequest();
  if (b.names !== undefined) return reply(setManyApercu(getDb(), b.names, !!b.public));
  return reply(setApercu(getDb(), String(b.name || ""), !!b.public));
}
