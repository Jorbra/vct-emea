// The Game Changers EMEA 2027 season, as announced: the events (boxes of the diagram) and who goes where (its arrows).
// x and w are the box's place and width in months (0 = 1 January, 12 = 31 December). Pure.

export const GC_ROWS = ["Tier 1", "Tier 2", "Cash Cups", "Regional", "VCT EMEA open qualifiers"];

const cup = (id, x) => ({ id, row: 2, x, w: 0.43, kind: "cup", name: "Cash Cup" });
export const GC_EVENTS = [
  { id: "kick", row: 0, x: 0.47, w: 0.64, kind: "ko", name: "Kickoff" },
  { id: "g1", row: 0, x: 1.88, w: 0.76, kind: "s1", stage: 1, name: "Group Stage", teams: 10 },
  { id: "po1", row: 0, x: 3.53, w: 0.6, kind: "s1", stage: 1, name: "Play-offs", teams: 8 },
  { id: "g2", row: 0, x: 5.01, w: 0.76, kind: "s2", stage: 2, name: "Group Stage", teams: 10 },
  { id: "po2", row: 0, x: 6.79, w: 1.15, kind: "s2", stage: 2, name: "Play-offs", teams: 8 },
  { id: "gcc", row: 0, x: 8.59, w: 0.93, kind: "gcc", name: "GCC" },
  { id: "pi1", row: 1, x: 2.79, w: 0.68, kind: "s1", stage: 1, name: "Play-ins" },
  { id: "pi2", row: 1, x: 5.93, w: 0.68, kind: "s2", stage: 2, name: "Play-ins" },
  cup("c1", 1.32), cup("c2", 2.14), cup("c3", 3.07), cup("c4", 4.28), cup("c5", 5.29), cup("c6", 6.14), cup("c7", 7.25), cup("c8", 8.28), cup("c9", 9.28), cup("c10", 10.27),
  { id: "r1", row: 3, x: 0, w: 2.79, kind: "reg", name: "Regional Stage 1" },
  { id: "r2", row: 3, x: 3.46, w: 2.48, kind: "reg", name: "Regional Stage 2" },
  { id: "q1", row: 4, x: 0.4, w: 0.67, kind: "qual", name: "Open qualifiers" },
  { id: "q2", row: 4, x: 1.17, w: 0.54, kind: "qual", name: "Qualifier play-ins" },
  { id: "q3", row: 4, x: 1.97, w: 0.67, kind: "qual", name: "Open qualifiers" },
  { id: "q4", row: 4, x: 2.82, w: 0.63, kind: "qual", name: "Qualifier play-offs" },
  { id: "q5", row: 4, x: 3.89, w: 0.67, kind: "qual", name: "Open qualifiers" },
  { id: "q6", row: 4, x: 4.6, w: 0.54, kind: "qual", name: "Qualifier play-ins" },
  { id: "q7", row: 4, x: 5.22, w: 0.67, kind: "qual", name: "Open qualifiers" },
  { id: "q8", row: 4, x: 6.03, w: 0.63, kind: "qual", name: "Qualifier play-offs" },
  { id: "k28", row: 4, x: 9.99, w: 1.62, kind: "qual", name: "Kickoff 2028 qualifying period" },
];

// from -> to: n teams. Without "from", where they come from is written above the box. each: one team per cup or per region.
export const GC_MOVES = [
  { source: "Stage 3 2026", to: "kick", n: 7 },
  { source: "GCC 2026", to: "g1", n: 3 },
  { source: "Most championship points", to: "gcc", n: 2 },
  { from: "kick", to: "g1", n: 7 },
  { from: "g1", to: "po1", n: 4 },
  { from: "g1", to: "pi1", n: 6 },
  { from: "pi1", to: "po1", n: 4 },
  { from: "pi1", to: "g2", n: 2 },
  { from: "po1", to: "g2", n: 8 },
  { from: "g2", to: "po2", n: 4 },
  { from: "g2", to: "pi2", n: 6 },
  { from: "pi2", to: "po2", n: 4 },
  { from: "po2", to: "gcc", n: 1 },
  { from: "c1", to: "pi1", n: 1 }, { from: "c2", to: "pi1", n: 1 },
  { from: "c3", to: "pi2", n: 1 }, { from: "c4", to: "pi2", n: 1 }, { from: "c5", to: "pi2", n: 1 },
  { from: "r1", to: "pi1", n: 1, each: "region" },
  { from: "r2", to: "pi2", n: 1, each: "region" },
];

/** The first and last month (0-11) an event takes a real part of (a few days at either end do not count). */
export function gcMonths(e) {
  const a = Math.floor(e.x + 0.3), b = Math.floor(e.x + e.w - 0.3);
  return [a, Math.max(a, Math.min(11, b))];
}

/** For the phone: the events month by month (the month they start in), each with its moves. */
export function gcByMonth() {
  const out = Array.from({ length: 12 }, (_, month) => ({ month, events: [] }));
  for (const e of [...GC_EVENTS].sort((a, b) => a.row - b.row || a.x - b.x)) {
    const [a, b] = gcMonths(e);
    out[a].events.push({ ...e, until: b, out: GC_MOVES.filter((m) => m.from === e.id), in: GC_MOVES.filter((m) => m.to === e.id && m.source) });
  }
  return out.filter((m) => m.events.length);
}
