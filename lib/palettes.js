// The site's colours, chosen by each visitor in the theme menu (components/theme.jsx), kept on the device (vct-palette).
// A palette is two colours: the background in dark (the cards, lines and grey text are made from it) and the colour of
// buttons and numbers (in light too, a little darker there). The first one is the site's own.
// [key, English name, background, accent]
export const PALETTES = [
  ["", "Slate", "#1d222d", "#c9f03c"],
  ["nuit", "Night blue", "#141c2e", "#c9f03c"],
  ["minuit", "Midnight", "#0f1117", "#ff4655"],
  ["bordeaux", "Burgundy", "#26161a", "#ff4655"],
  ["lave", "Lava", "#241612", "#ff7a2f"],
  ["cafe", "Coffee", "#261f1a", "#e8b04a"],
  ["sable", "Sand", "#29261f", "#f2d16b"],
  ["foret", "Forest", "#15231b", "#7ee081"],
  ["menthe", "Mint", "#16262a", "#5ef2b0"],
  ["ocean", "Ocean", "#0f2430", "#2ee6c5"],
  ["glace", "Ice", "#182633", "#6fc3ff"],
  ["violet", "Violet", "#1e1a2e", "#b69cff"],
  ["rose", "Pink", "#2a1723", "#ff7ab8"],
  ["gris", "Grey", "#222222", "#f5a524"],
  ["carbone", "Carbon", "#181818", "#ffffff"],
  ["saphir", "Sapphire", "#121a33", "#4d8dff"],
  ["emeraude", "Emerald", "#0f2620", "#2fe39a"],
  ["rubis", "Ruby", "#2a1018", "#ff3d6e"],
  ["ambre", "Amber", "#261c0f", "#ffc23d"],
  ["or", "Gold", "#1d1a14", "#e6c36a"],
  ["corail", "Coral", "#2b1a1a", "#ff8a6b"],
  ["cerise", "Cherry", "#2a141c", "#ff5c8a"],
  ["sakura", "Sakura", "#2a1f26", "#ffb7d0"],
  ["lavande", "Lavender", "#24203a", "#c9b6ff"],
  ["synthwave", "Synthwave", "#1f1433", "#ff5fd2"],
  ["cyber", "Cyber", "#1a1030", "#f2ff3d"],
  ["aube", "Dawn", "#2a1f2e", "#ffb86b"],
  ["turquoise", "Turquoise", "#102a2c", "#3ee0d0"],
  ["arctique", "Arctic", "#1a2630", "#9fe8ff"],
  ["olive", "Olive", "#22251a", "#c8d65b"],
  ["aurore", "Aurora", "#13202e", "#7cf5a8"],
];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const lum = (c) => {
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// a lighter step of the background, toward white
const lift = (c, t) => hex(c.map((v) => v + (255 - v) * t));
// the text on a button of that colour: dark on a bright one, white on a deep one
const ink = (c) => (lum(c) > 0.3 ? hex(c.map((v) => v * 0.1)) : "#ffffff");

// the same on the gradient buttons of the new look: white, with a gradient going darker, only on a really deep colour
const deep = (c) => (lum(c) < 0.18 ? "--rf2-ink:#ffffff;--rf2-end:#000000" : "");

/** The style of every palette but the first (the site's own colours are in globals.css). Pure. */
export function paletteCss() {
  return PALETTES.slice(1).map(([k, , bg, ac]) => {
    const b = rgb(bg), a = rgb(ac);
    const dk = lum(a) > 0.85 ? [29, 28, 27] : a.map((v) => v * 0.72); // the accent on a light background (white: near black)
    const sel = `html[data-palette="${k}"]`;
    return `${sel}:not([data-theme="light"]){--bg:${bg};--surface:${lift(b, 0.05)};--surface-2:${lift(b, 0.1)};--line:${lift(b, 0.18)};--muted:${lift(b, 0.6)}}`
      + `${sel}:not([data-accent]){--lime:${ac};--lime-ink:${ink(a)}}`
      + `${sel}[data-theme="light"]:not([data-accent]){--lime:${lum(a) > 0.6 ? hex(dk) : ac};--lime-ink:${ink(lum(a) > 0.6 ? dk : a)};${deep(lum(a) > 0.6 ? dk : a)}}`;
  }).join("");
}
