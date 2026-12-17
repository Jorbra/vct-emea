import { getDb } from "../../../lib/db.js";
import { saveStep } from "../../../lib/season27db.js";
import { badRequest, currentEditor, readBody, reply, unauthorised } from "../../../lib/session.js";

export const dynamic = "force-dynamic";

// POST { id, lp, vlr, stage, start, end, add, out, order, matches }: what an editor sets for one step of the 2027 season.
export async function POST(req) {
  if (!(await currentEditor())) return unauthorised();
  const b = await readBody(req);
  if (!b) return badRequest();
  return reply(saveStep(getDb(), String(b.id || ""), b));
}
