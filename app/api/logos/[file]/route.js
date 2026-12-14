import crypto from "node:crypto";
import { getDb } from "../../../../lib/db.js";

// Serves the logos saved in the database, so a logo added in the editor shows up at once.
const TYPES = { png: "image/png", svg: "image/svg+xml", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg" };

export const dynamic = "force-dynamic";

// Each logo read from the database is kept here 10 minutes (one database trip per logo, not per visitor); saving a
// logo in the editor empties it. Its tag (a hash of the picture) lets a browser that already has it get a short "same".
const KEEP_MS = 10 * 60 * 1000;
function kept(file) {
  const now = Date.now();
  const box = globalThis.__logoData || (globalThis.__logoData = new Map());
  const hit = box.get(file);
  if (hit && now - hit.at < KEEP_MS) return hit;
  const row = getDb().prepare("SELECT data FROM lp_logos WHERE file = ?").get(file);
  const data = row ? Buffer.from(row.data) : null;
  const item = { at: now, data, etag: data ? `"${crypto.createHash("sha1").update(data).digest("hex").slice(0, 16)}"` : "" };
  if (box.size > 400) box.clear();
  box.set(file, item);
  return item;
}

export async function GET(req, { params }) {
  const { file } = await params;
  // Letters with accents and spaces too (KRÜ.png, "BJK FE.png" put in the folder by hand); never a slash, so never outside public/logos.
  const m = /^[\p{L}\p{N}][\p{L}\p{N}\p{M} _.[\]()'&+-]{0,99}\.(png|svg|webp|jpe?g)$/iu.exec(file || "");
  if (!m) return new Response("Not found", { status: 404 });
  const { data, etag } = kept(file);
  if (!data) return new Response("Not found", { status: 404 });
  const headers = {
    "Content-Type": TYPES[m[1].toLowerCase()],
    // fresh 5 minutes as before; after that the browser shows its copy at once and checks for a new one behind
    "Cache-Control": "public, max-age=300, stale-while-revalidate=604800",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  };
  if ((req.headers.get("if-none-match") || "").split(/\s*,\s*/).includes(etag)) return new Response(null, { status: 304, headers });
  return new Response(data, { headers });
}
