import { ImageResponse } from "next/og";
import { getDb, getState } from "../../../../lib/db.js";
import { overlayData } from "../../../../lib/overlay.js";
import { logoPng, teamTint } from "../../../../lib/teamtint.js";
import { fondColor } from "../../../../lib/widget.js";
import ASSETS from "../../../../lib/valorant-assets.json";

export const dynamic = "force-dynamic";

const W = 728;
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
  const [tintA, tintB, logoA, logoB] = await Promise.all([
    teamTint(db, m.a && m.a.logo).catch(() => null), teamTint(db, m.b && m.b.logo).catch(() => null),
    logoPng(db, m.a && m.a.logo), logoPng(db, m.b && m.b.logo),
  ]);
  const ca = fondColor(tintA, "#7a1a2c");
  const cb = fondColor(tintB, "#24324f");
  const big = H * 1.15;
  const fade = (c, a) => c.replace("rgb(", "rgba(").replace(")", `, ${a})`);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: "#0b0c10", overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {splash ? <img src={splash} width={W} height={W * 9 / 16} style={{ position: "absolute", left: 0, top: (H - W * 9 / 16) / 2 }} alt="" /> : null}
        {/* the map toned down, so the colours and the text stand out */}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: splash ? "rgba(10,11,15,0.35)" : "#101218" }} />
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
    { width: W, height: H, headers: { "Cache-Control": "public, max-age=600, s-maxage=600" } },
  );
}
