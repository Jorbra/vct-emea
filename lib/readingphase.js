// The reading indicator's state, shared by the editor's page and the tests. Pure, no I/O.
// Reads come in bursts (vlr.gg's pages 10 s apart): a burst counts as one read until 12 s pass with nothing new.
export const BURST = 12000;

/** A source's state from its last line: "reading", "done" or "idle". now: the server's clock. */
export function phaseOf(r, now) {
  if (!r) return "idle";
  if (r.state === "reading") return "reading";
  const end = Date.parse(r.end || r.at);
  return now - end < BURST ? "reading" : "done";
}

/**
 * What a read is, in words: [text, vars] for tr(). w: { kind, events, a, b, name } (lib/reading.js); ev: an event's key -> its name.
 * Pure: the page translates the result.
 */
export function labelOf(w, ev = (e) => e) {
  if (!w) return null;
  const events = (w.events || []).map(ev);
  const list = events.length > 2 ? `${events.slice(0, 2).join(", ")} +${events.length - 2}` : events.join(", ");
  switch (w.kind) {
    case "event": return list ? ["{event}", { event: list }] : null;
    case "match": return ["{event}: {a} – {b}", { event: list, a: w.a || "?", b: w.b || "?" }];
    case "team": return ["team {name}", { name: w.name || "" }];
    case "player": return ["player {name}", { name: w.name || "" }];
    case "tournament": return ["tournament page {name}", { name: String(w.name || "").split("/").join(" · ") }];
    case "search": return ["search “{name}”", { name: w.name || "" }];
    case "logos": return ["team logos", {}];
    default: return w.name ? ["{event}", { event: String(w.name).split("/").join(" · ") }] : null;
  }
}
