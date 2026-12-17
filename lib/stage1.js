// VCT EMEA Stage 1: Europe Open (2027), as announced: the steps and how many teams go from one to the next. Pure.
// n is [least, most]. The places x, y, w, h are those of the drawing (components/Stage1.jsx).

const q = (i, x, y) => ({ id: "q" + i, x, y, w: 158, h: 62, kind: "qual", name: `Qualifier ${i}` });
export const S1_STEPS = [
  { id: "kick", x: 22, y: 128, w: 266, h: 112, kind: "lime", name: "Kickoffs Berlin", notes: ["8 partner teams", "4 non-partner teams"], teams: 12 },
  q(1, 22, 334), q(2, 22, 409), q(3, 22, 484),
  { id: "pi", x: 300, y: 334, w: 158, h: 212, kind: "white", name: "Open Play-Ins", notes: ["16 teams"], teams: 16 },
  { id: "masters", x: 609, y: 15, w: 266, h: 112, kind: "violet", name: "Masters Seoul" },
  q(4, 578, 334), q(5, 578, 409), q(6, 578, 484),
  { id: "p1", x: 856, y: 334, w: 158, h: 212, kind: "plum", name: "Open Playoffs", notes: ["Phase 1", "16 teams"], teams: 16 },
  { id: "p2", x: 1134, y: 334, w: 158, h: 212, kind: "plum", name: "Open Playoffs", notes: ["Phase 2", "16 teams"], teams: 16 },
  { id: "cup", x: 1437, y: 126, w: 266, h: 112, kind: "lime", name: "Cup 1", notes: ["12 teams"], teams: 12 },
];

// The teams that the Kickoffs send to the Masters (0 to 3) are not in the Play-Ins, and what the Play-Ins send where depends
// on them too: a step always fills up, the least of one arrow going with the most of another.
export const S1_MOVES = [
  { from: "kick", to: "masters", n: [0, 3] },
  { from: "kick", to: "pi", n: [5, 8] },
  { from: "q1", to: "pi", n: [4, 4] }, { from: "q2", to: "pi", n: [3, 3] }, { from: "q3", to: "pi", n: [1, 4] },
  { from: "masters", to: "p2", n: [0, 3] },
  { from: "pi", to: "p2", n: [5, 8] },
  { from: "pi", to: "p1", n: [0, 3] },
  { from: "q4", to: "p1", n: [4, 4] }, { from: "q5", to: "p1", n: [4, 4] }, { from: "q6", to: "p1", n: [1, 4] },
  { source: "Wildcard", to: "p1", n: [3, 3] }, { source: "Game Changers", to: "p1", n: [1, 1] },
  { from: "p1", to: "p2", n: [8, 8] },
  { from: "p2", to: "cup", n: [7, 8] },
];

export const s1Count = ([a, b]) => (a === b ? String(a) : `${a}-${b}`);
