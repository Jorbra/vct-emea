import { NextResponse } from "next/server";
import { agentKit, norm } from "../../../lib/agentkit.js";

export const dynamic = "force-dynamic";

// GET ?k=omen: one agent's abilities with their whole texts (fr and en), for the table of agents when a visitor opens one.
export async function GET(req) {
  const k = norm(new URL(req.url).searchParams.get("k"));
  const a = k ? agentKit().find((x) => x.key === k) : null;
  if (!a) return NextResponse.json({ error: "Unknown agent." }, { status: 404 });
  const abilities = a.abilities.map((x) => ({ slot: x.slot, fr: { name: x.fr.name, text: x.fr.text }, en: { name: x.en.name, text: x.en.text } }));
  return NextResponse.json({ key: a.key, abilities }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
