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
