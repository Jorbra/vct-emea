// Small drawn icons for a tournament's links (its site, its bracket, its rules, the networks): plain shapes in the text's color.
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const SHAPES = {
  Website: <path {...line} d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h4.5v-5.5h3V20H18V9.800" />,
  Bracket: <path {...line} d="M3 5h6v5H3M3 14h6v5H3M9 7.500h4.500v9H9M13.500 12H21" />,
  Rules: <path {...line} d="M6 3.500h8.500L18.500 7.500v13H6zM14 3.500V8h4.500M9 12h6.500M9 15.500h6.500" />,
  Facebook: <path {...line} strokeWidth="2.400" d="M15.500 4.500h-1.500a3 3 0 0 0-3 3V20.500M8 12h6.500" />,
  Instagram: <><rect {...line} x="4" y="4" width="16" height="16" rx="4.500" /><circle {...line} cx="12" cy="12" r="3.700" /><circle cx="16.600" cy="7.400" r="1.100" fill="currentColor" /></>,
  X: <path {...line} strokeWidth="2.200" d="M5 4.500 19 19.500M19 4.500 5 19.500" />,
  Twitch: <path {...line} d="M5 4h15v10l-3.500 3.500H13L10 20.500v-3H5zM11 8v4.500M15.500 8v4.500" />,
  YouTube: <><rect {...line} x="3" y="5.500" width="18" height="13" rx="3.500" /><path d="M10.200 9v6l5-3z" fill="currentColor" /></>,
  TikTok: <path {...line} strokeWidth="2.200" d="M13.500 4v11.500a3.500 3.500 0 1 1-3.500-3.500M13.500 4c.4 2.600 2.200 4.300 5 4.500" />,
  Discord: <><path {...line} d="M8.500 6C6.500 6.300 5 7 5 7c-1.500 3-2 6-1.800 9.500 1.500 1.200 3 1.800 4.600 2L9 16.500M15.500 6c2 .3 3.500 1 3.500 1 1.500 3 2 6 1.800 9.500-1.500 1.200-3 1.800-4.600 2L15 16.500M8 16.300c2.600 1 5.400 1 8 0M8.500 6.500c2.300-.7 4.700-.7 7 0" /><circle cx="9.200" cy="12" r="1.400" fill="currentColor" /><circle cx="14.800" cy="12" r="1.400" fill="currentColor" /></>,
};

/** The icon of a kind of link, or its first letters when it has none. */
export default function LinkIcon({ type }) {
  const shape = SHAPES[type];
  if (!shape) return <span>{type === "VLR" ? type : String(type).slice(0, 2).toUpperCase()}</span>;
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{shape}</svg>;
}
