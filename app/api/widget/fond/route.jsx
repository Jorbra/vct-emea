import { ImageResponse } from "next/og";
import { getDb, getState } from "../../../../lib/db.js";
import { overlayData } from "../../../../lib/overlay.js";
import { logoPng, teamTint } from "../../../../lib/teamtint.js";
import { fondColor } from "../../../../lib/widget.js";
import ASSETS from "../../../../lib/valorant-assets.json";

export const dynamic = "force-dynamic";

const W = 728;
const KEEP = 30 * 60e3; // a background is drawn once, then served from memory for this long
const kept = (globalThis.__widgetFond ||= new Map());
const splashes = (globalThis.__widgetSplash ||= new Map());

/** A map's picture, fetched once and made small (a JPEG data address the width of the background); "" when it cannot be had. */
async function splashOf(url) {
  if (!url) return "";
  if (splashes.has(url)) return splashes.get(url);
  let data = "";
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const { default: sharp } = await import("sharp");
      const jpg = await sharp(Buffer.from(await res.arrayBuffer())).resize(W).jpeg({ quality: 80 }).toBuffer();
      data = `data:image/jpeg;base64,${jpg.toString("base64")}`;
    }
  } catch { data = ""; }
  if (data) splashes.set(url, data);
  return data;
}
const H = 340;

// GET ?e=<event>&id=<match>&map=<map>: the phone widget's background (Scriptable, see /widget). Each team's colour on its side,
// its logo big and faint at the edge, the map being played (or the last one) behind. The script darkens it under the text.
export async function GET(req) {
  const u = new URL(req.url);
  const db = getDb();
  const o = overlayData(getState(db));
  const all = [...o.live, ...o.upcoming, ...o.results];
  const m = all.find((x) => x.event === u.searchParams.get("e") && x.id === u.searchParams.get("id"));
  if (!m) return new Response("Not found", { status: 404 });
  const wanted = String(u.searchParams.get("map") || "").toLowerCase();
  const mapKey = Object.keys(ASSETS.maps).find((k) => k.toLowerCase() === wanted);
  const splash = mapKey ? ASSETS.maps[mapKey].splash : "";
  // drawing one takes seconds (the map's picture is fetched): too long for the phone, which then keeps the old background
  const key = [m.event, m.id, mapKey || "", (m.a && m.a.logo) || "", (m.b && m.b.logo) || ""].join("|");
  const now = Date.now();
  const hit = kept.get(key);
  if (hit && now - hit.at < KEEP) return picture(hit);
  const [tintA, tintB, logoA, logoB, map] = await Promise.all([
    teamTint(db, m.a && m.a.logo).catch(() => null), teamTint(db, m.b && m.b.logo).catch(() => null),
    logoPng(db, m.a && m.a.logo), logoPng(db, m.b && m.b.logo), splashOf(splash),
  ]);
  const ca = fondColor(tintA, "#7a1a2c");
  const cb = fondColor(tintB, "#24324f");
  const big = H * 1.15;
  const fade = (c, a) => c.replace("rgb(", "rgba(").replace(")", `, ${a})`);
  const drawn = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: "#0b0c10", overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {map ? <img src={map} width={W} height={W * 9 / 16} style={{ position: "absolute", left: 0, top: (H - W * 9 / 16) / 2 }} alt="" /> : null}
        {/* the map toned down, so the colours and the text stand out */}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: map ? "rgba(10,11,15,0.35)" : "#101218" }} />
        {/* each team's colour glowing from its side */}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: `linear-gradient(90deg, ${ca} 0%, ${fade(ca, 0.75)} 20%, ${fade(ca, 0)} 52%)` }} />
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: `linear-gradient(270deg, ${cb} 0%, ${fade(cb, 0.75)} 20%, ${fade(cb, 0)} 52%)` }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoA ? <img src={logoA} width={big} height={big} style={{ position: "absolute", left: -big * 0.3, top: (H - big) / 2, objectFit: "contain", opacity: 0.22 }} alt="" /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoB ? <img src={logoB} width={big} height={big} style={{ position: "absolute", left: W - big * 0.7, top: (H - big) / 2, objectFit: "contain", opacity: 0.22 }} alt="" /> : null}
        {/* a soft light from the top, a darker bottom for the small text */}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.5) 100%)" }} />
      </div>
    ),
    { width: W, height: H },
  );
  const png = Buffer.from(await drawn.arrayBuffer());
  // a JPEG, a few times lighter than the PNG, for the phone to load it quickly
  let out = { at: now, type: "image/png", data: png };
  try {
    const { default: sharp } = await import("sharp");
    out = { at: now, type: "image/jpeg", data: await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toBuffer() };
  } catch { /* the PNG then */ }
  if (kept.size > 200) kept.clear();
  kept.set(key, out);
  return picture(out);
}

function picture(p) {
  return new Response(p.data, { headers: { "Content-Type": p.type, "Cache-Control": "public, max-age=600, s-maxage=600" } });
}
