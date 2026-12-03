// What a tournament's Liquipedia page shows besides its infobox and prize table: the format, the teams with their rosters,
// the group tables, every match (maps, agents, each player's K/D/A, the map veto) and the broadcast talent.
// Pure: the page's HTML (action=parse) in, plain data out. The same request as before, nothing more is asked of Liquipedia.
import { darkImagePath, decode, imagePath, section, text } from "./teaminfo.js";
import { countryCode } from "./teaminfo.js";

const cls = (tag) => decode((/class="([^"]*)"/.exec(tag) || [])[1] || "");
const has = (c, name) => new RegExp(`(^|\\s)${name}(\\s|$)`).test(c);
const num = (s) => { const n = parseInt(String(s).trim(), 10); return Number.isFinite(n) ? n : null; };
const known = (n) => !!n && !/^(tbd|tba|bye|definitions)$/i.test(String(n).trim());

/** The HTML without the <div> elements whose class matches re, and all they hold. */
function dropDivs(html, re) {
  const tok = /<div\b[^>]*>|<\/div>/g;
  let out = "";
  let from = 0;
  let depth = 0;
  let m;
  while ((m = tok.exec(html))) {
    if (depth) {
      depth += m[0] === "</div>" ? -1 : 1;
      if (!depth) from = tok.lastIndex;
    } else if (m[0] !== "</div>" && re.test(cls(m[0]))) {
      out += html.slice(from, m.index);
      depth = 1;
    }
  }
  return out + (depth ? "" : html.slice(from));
}

/** The items of the lists of some HTML, in order: { depth (0 for the outer list), text }; an item's own words, without its sub-list. */
function listItems(html) {
  const out = [];
  const open = [];
  let depth = -1;
  for (const m of html.matchAll(/<(\/?)(ul|ol|li)\b[^>]*>/g)) {
    const close = m[1] === "/";
    const top = open[open.length - 1];
    if (m[2] === "li" && !close) {
      open.push({ start: m.index + m[0].length, depth, cut: false });
    } else if (top && !top.cut && (m[2] !== "li" || close)) {
      // the item's words end at its first sub-list, or at its end
      const t = text(html.slice(top.start, m.index));
      if (t) out.push({ depth: Math.max(0, top.depth), text: t });
      top.cut = true;
    }
    if (m[2] === "li" && close) open.pop();
    if (m[2] !== "li") depth += close ? -1 : 1;
  }
  return out;
}

/** The first paragraphs of the About part: what the event is. */
function about(html) {
  const part = section(html, "About");
  const head = part.split(/<div class="mw-heading|<h3/)[0];
  return [...head.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => text(m[1])).filter(Boolean).slice(0, 3);
}

/** The format: the lines of its lists, without the parts hidden behind "Show". */
function format(html) {
  const part = section(html, "Format");
  if (!part) return [];
  return listItems(dropDivs(part, /general-collapsible/)).slice(0, 40);
}

/** A team card's members: { name, cc, role } ("Head Coach", "DNP"...). */
function members(html) {
  return html.split(/class="team-participant-card__member"/).slice(1).map((m) => {
    const name = text((/<span class="name"[^>]*>([\s\S]*?)<\/span>/.exec(m) || [])[1] || "");
    const country = decode((/class="flag"[^>]*>\s*(?:<a[^>]*>)?\s*<img[^>]*alt="([^"]*)"/.exec(m) || [])[1] || "");
    const role = [...m.matchAll(/class="team-participant-card__member-role[^"]*"[^>]*>([\s\S]*?)<\/div>/g)].map((r) => text(r[1])).filter(Boolean).join(", ");
    return { name, cc: countryCode(country), role };
  }).filter((p) => p.name);
}

/** The teams taking part: { team, logo, logoDark, label ("Qualified", "Invited"), qualifier, rosters: [{ title ("Main", "Subs", "Staff"), members }] }. */
function participants(html) {
  const part = section(html, "Participants");
  if (!part) return [];
  return part.split(/class="general-collapsible[^"]*team-participant-card"/).slice(1).map((card) => {
    const full = (/team-participant-card__opponent-full[\s\S]*?(?=team-participant-card__label|$)/.exec(card) || [card])[0];
    const team = decode((/<a[^>]*title="([^"]*)"/.exec(full) || [])[1] || "");
    const label = text((/team-participant-card__label"[^>]*>([\s\S]*?)<\/div>/.exec(card) || [])[1] || "");
    const qualifier = text((/team-participant-card__qualifier-details"[^>]*>([\s\S]*?)<\/span>/.exec(card) || [])[1] || "");
    const titles = Object.fromEntries([...card.matchAll(/data-toggle-area-btn="(\d+)"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => [m[1], text(m[2])]));
    const parts = card.split(/data-toggle-area-content="(\d+)"/);
    const rosters = [];
    for (let i = 1; i < parts.length; i += 2) {
      const list = members(parts[i + 1]);
      if (list.length) rosters.push({ title: titles[parts[i]] || "", members: list });
    }
    // a card without tabs: one list of players
    if (!rosters.length) { const list = members(card); if (list.length) rosters.push({ title: "", members: list }); }
    return { team, logo: imagePath(full), logoDark: darkImagePath(full), label, qualifier, rosters };
  }).filter((t) => known(t.team));
}

/** The title of the heading nearest before a place of the page ("Group A"). */
function headingBefore(html, at) {
  const all = [...html.slice(0, at).matchAll(/<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/g)];
  return all.length ? text(all[all.length - 1][1]) : "";
}

/**
 * The standings tables (groups, Swiss stage, league): { title, columns (after the place and the team), rows: [{ place, team, logo,
 * logoDark, cells, status ("up", "down", "stay"...) }] }. A heading with several tables (a Swiss stage's rounds) keeps its last one.
 */
function standings(html) {
  const out = new Map();
  for (const m of html.matchAll(/<div class="[^"]*\bstandings[^"]*"[^>]*>[\s\S]*?<\/table>/g)) {
    const rowsHtml = [...m[0].matchAll(/<tr([^>]*)>([\s\S]*?)<\/tr>/g)];
    const head = rowsHtml.find((r) => (r[2].match(/<th/g) || []).length > 2);
    const heads = head ? [...head[2].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((c) => text(c[1])) : [];
    // the team's column: "Participant", after the place and sometimes a column of arrows (the move since the last round)
    const ti = Math.max(1, heads.findIndex((c) => /^(participant|team)$/i.test(c)));
    const columns = heads.slice(ti + 1);
    let body = rowsHtml.filter((r) => /row--body/.test(r[1]));
    // a table with its state after each round (Week 1, Week 2...): the last round only
    const round = (r) => Number((/data-toggle-area-content="(\d+)"/.exec(r[1]) || [])[1] || 0);
    const last = Math.max(0, ...body.map(round));
    if (last) body = body.filter((r) => round(r) === last);
    const rows = body.map((r) => {
      const cells = [...r[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]);
      if (cells.length <= ti) return null;
      const team = decode((/<a[^>]*title="([^"]*)"/.exec(cells[ti]) || [])[1] || "") || text(cells[ti]);
      return { place: text(cells[0]), team, logo: imagePath(cells[ti]), logoDark: darkImagePath(cells[ti]), cells: cells.slice(ti + 1).map(text), status: decode((/data-position-status="([^"]*)"/.exec(r[1]) || [])[1] || "") };
    }).filter(Boolean);
    if (!rows.length) continue;
    const title = text((/class="table2__title"[^>]*>([\s\S]*?)<\/div>/.exec(m[0]) || [])[1] || "") || headingBefore(html, m.index) || "Standings";
    out.set(title, { title, columns, rows });
  }
  return [...out.values()];
}

/** The round of each bracket match, by where its tag starts: the column titles of its bracket ("Upper Bracket Semifinals"). */
function bracketRounds(h) {
  const out = new Map();
  const tok = /<div\b[^>]*>|<\/div>/g;
  const stack = [];
  const headers = [];
  let id = 0;
  let m;
  while ((m = tok.exec(h))) {
    if (m[0] === "</div>") { stack.pop(); continue; }
    const c = cls(m[0]);
    if (has(c, "brkts-round-header")) headers.push({ parent: stack.length ? stack[stack.length - 1].id : -1, titles: [] });
    else if (has(c, "brkts-header-div") && headers.length) {
      // the title, then the same title again for small screens, then its short forms
      const words = text(h.slice(tok.lastIndex, tok.lastIndex + 400).split("<div")[0]).split(" ");
      const half = words.length % 2 === 0 && words.slice(0, words.length / 2).join(" ") === words.slice(words.length / 2).join(" ");
      headers[headers.length - 1].titles.push((half ? words.slice(0, words.length / 2) : words).join(" "));
    } else if (/^brkts-match(\s|$)/.test(c)) {
      // its bracket's titles: the last header row placed in one of its parents; each sub-bracket around it is one column further left
      for (let i = headers.length - 1; i >= 0; i--) {
        const p = stack.findIndex((e) => e.id === headers[i].parent);
        if (p < 0) continue;
        const lower = stack.slice(p + 1).filter((e) => has(e.c, "brkts-round-lower")).length;
        const t = headers[i].titles;
        out.set(m.index, t[t.length - 1 - lower] || "");
        break;
      }
    }
    if (!/\/>$/.test(m[0])) stack.push({ id: id++, c });
  }
  return out;
}

/** The maps of a match: { map, sa, sb, ha: [def, atk], hb, aa (team a's agents), ab, players: [[side ("a"|"b"), name, agent, k, d, a]] }. */
function games(chunk) {
  const rows = chunk.split(/class="brkts-popup-body-grid-row"/).slice(1).map((r) => r.split(/class="brkts-popup-game-detail/)[0]);
  const list = rows.map((r) => {
    const map = decode((/class="brkts-popup-spaced"><a[^>]*title="([^"]*)"/.exec(r) || [])[1] || "");
    const sc = [...r.matchAll(/detailed-scores-main-score">([\s\S]*?)<\/div>/g)].map((x) => num(text(x[1])));
    const halves = [...r.matchAll(/brkts-popup-body-detailed-score [^"]*">([\s\S]*?)<\/span>/g)].map((x) => num(text(x[1])));
    const thumbs = r.split(/class="brkts-popup-body-element-thumbs /).slice(1).map((t) => [...t.matchAll(/<img[^>]*alt="([^"]*)"/g)].map((x) => decode(x[1])).slice(0, 5));
    return { map, sa: sc[0] ?? null, sb: sc[1] ?? null, ha: halves.slice(0, 2), hb: halves.slice(4, 6), aa: thumbs[0] || [], ab: thumbs[1] || [], players: [] };
  }).filter((g) => g.map && g.sa !== null);
  const details = chunk.split(/class="brkts-popup-game-detail"/).slice(1);
  details.forEach((d, i) => {
    const map = decode((/game-detail-header-summary">[\s\S]*?title="([^"]*)"/.exec(d) || [])[1] || "");
    const g = list.find((x, j) => x.map === map && !x.players.length && j >= i - 1) || list[i];
    if (!g) return;
    for (const p of d.matchAll(/class="brkts-popup-game-detail-player( flipped)?"[\s\S]*?game-detail-player-character">([\s\S]*?)<\/div>\s*<a[^>]*>([\s\S]*?)<\/a>[\s\S]*?game-detail-player-stats"><div>([\s\S]*?)<\/div>/g)) {
      const [k, dd, a] = text(p[4]).split("/").map(num);
      // short rows: a tournament has hundreds of them, kept with its page
      g.players.push([p[1] ? "b" : "a", text(p[3]), decode((/title="([^"]*)"/.exec(p[2]) || [])[1] || ""), k, dd, a]);
    }
  });
  return list;
}

/** The map veto: [{ kind ("ban" | "pick" | "decider"), a (team a's map), b (team b's) }], a decider's map in a. */
function veto(chunk) {
  const out = [];
  for (const r of chunk.matchAll(/class="brkts-popup-veto-row">([\s\S]*?)(?=class="brkts-popup-veto-row"|<\/div><\/div><\/div>)/g)) {
    const kind = (/data-label-type="veto-([a-z]+)"/.exec(r[1]) || [])[1];
    if (!kind) continue;
    const maps = [...r[1].matchAll(/<a[^>]*title="([^"]*)"/g)].map((x) => decode(x[1]));
    out.push({ kind, a: maps[0] || "", b: kind === "decider" ? "" : maps[1] || "" });
  }
  return out;
}

/**
 * Every match of the page, in its order: { stage (the match list's title or the bracket round), a, b, sa, sb, done, at, bo, vlr,
 * games, veto }. Names Liquipedia has not set yet ("TBD") come as "".
 */
function matches(h) {
  const rounds = bracketRounds(h);
  const titles = [...h.matchAll(/<div class="[^"]*(?<=["\s])brkts-matchlist-title(?=["\s])[^"]*"[^>]*>([\s\S]{0,600})/g)].map((m) => {
    const bold = /^\s*<b[^>]*>([\s\S]*?)<\/b>/.exec(m[1]);
    return { at: m.index, title: bold ? text(bold[1]) : text(m[1].split("</div>")[0]).replace(/\s*\b(show|hide)\b[\s\S]*$/i, "") };
  });
  const starts = [...h.matchAll(/class="(brkts-matchlist-match|brkts-match) /g)].map((m) => ({ at: m.index, kind: m[1] === "brkts-match" ? "bracket" : "list" }));
  return starts.map((s, i) => {
    const chunk = h.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : h.length);
    const names = [];
    for (const m of chunk.matchAll(/<div class="[^"]*(?<=["\s])(?:brkts-matchlist-opponent|brkts-opponent-entry)(?=["\s])[^"]*"[^>]*>/g)) {
      const n = decode((/aria-label="([^"]*)"/.exec(m[0]) || [])[1] || "").trim();
      if (names.length < 2) names.push(known(n) ? n : "");
    }
    const scoreRe = s.kind === "list" ? /class="brkts-matchlist-cell brkts-matchlist-score[^"]*"[^>]*>\s*<div class="brkts-matchlist-cell-content">([\s\S]*?)<\/div>/g : /brkts-opponent-score-inner">([\s\S]*?)<\/div>/g;
    const sc = [...chunk.matchAll(scoreRe)].map((m) => num(text(m[1])));
    const ts = Number((/data-timestamp="(\d{9,11})"/.exec(chunk) || [])[1]);
    // the tag starts after `<div ` on the bracket's side: the round map holds where the tag starts
    const tagAt = h.lastIndexOf("<div", s.at);
    const stage = s.kind === "list" ? ([...titles].reverse().find((t) => t.at < s.at) || {}).title || "" : rounds.get(tagAt) || "";
    const vlr = (/href="(https?:\/\/(?:www\.)?vlr\.gg\/\d+[^"]*)"/.exec(chunk) || [])[1] || "";
    return {
      stage, a: names[0] || "", b: names[1] || "", sa: sc[0] ?? null, sb: sc[1] ?? null, done: /data-finished="finished"/.test(chunk),
      at: ts ? new Date(ts * 1000).toISOString() : "", bo: num((/\(Bo(\d)\)/.exec(chunk) || [])[1] || "") || 0, vlr: decode(vlr),
      games: games(chunk), veto: veto(chunk),
    };
  }).filter((m) => m.a || m.b);
}

/** The broadcast talent: [{ tab ("English Broadcast"...), roles: [{ role ("Hosts"...), people: [{ id, name, cc }] }] }]. */
function talent(html) {
  const part = section(html, "Talent");
  if (!part) return [];
  const tabs = [...part.matchAll(/<li class="tab(\d+)[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => [m[1], text(m[2])]);
  const blocks = tabs.length
    ? tabs.map(([n, tab]) => ({ tab, html: (part.split(new RegExp(`class="content${n}"`))[1] || "").split(/class="content\d+"/)[0] }))
    : [{ tab: "", html: part }];
  return blocks.map(({ tab, html: b }) => ({
    tab,
    roles: [...b.matchAll(/<li><b>([\s\S]*?)<\/b>\s*<ul>([\s\S]*?)<\/ul><\/li>/g)].map((r) => ({
      role: text(r[1]).replace(/:$/, ""),
      people: [...r[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((p) => {
        const country = decode((/class="flag"[\s\S]*?<img[^>]*alt="([^"]*)"/.exec(p[1]) || [])[1] || "");
        const id = text((/<\/span>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(p[1]) || [])[1] || "") || text(p[1].replace(/\([^)]*\)/g, ""));
        const name = (/\(([^)]*)\)\s*$/.exec(text(p[1])) || [])[1] || "";
        return { id, name, cc: countryCode(country) };
      }).filter((p) => p.id),
    })).filter((r) => r.people.length),
  })).filter((t) => t.roles.length);
}

// sub-pages that hold nothing the page shows ("Statistics" is read: the players' and the maps' numbers)
const NOT_A_STAGE = /^(additional_content|media|broadcasts?|news|results|qualification|qualifiers?)$/i;

/**
 * The stages of a tournament on pages of their own, as the part after its title ("Group_Stage", "Swiss_Stage", "Statistics"): the
 * links of its page to pages under it, at most 6. title: the page's title ("VCT/2025/EMEA League/Stage 1").
 */
export function tournamentTabs(html, title) {
  const root = String(title || "").replace(/ /g, "_");
  if (!root) return [];
  const out = [];
  for (const m of String(html || "").matchAll(/href="\/valorant\/([^"#?]+)"/g)) {
    let href = decode(m[1]);
    try { href = decodeURIComponent(href); } catch { /* not %-encoded */ }
    if (!href.startsWith(root + "/")) continue;
    const sub = href.slice(root.length + 1);
    if (!sub || sub.includes("/") || NOT_A_STAGE.test(sub) || out.includes(sub)) continue;
    out.push(sub);
  }
  return out.slice(0, 6);
}

/**
 * A tournament's Statistics page: its tables (players, maps picked, sides, maps banned), { title, columns, rows: [{ cells, cc }] }.
 * A cell is its text, or the names of its pictures when it has only pictures (a team's logo, the agents played); cc: the row's flag.
 */
export function parseTournamentStats(html) {
  const h = String(html || "").replace(/&#95;/g, "_");
  const out = [];
  for (const t of h.matchAll(/<table[\s\S]*?<\/table>/g)) {
    const rows = [...t[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => c[1]));
    if (rows.length < 2) continue;
    const [head, ...body] = rows;
    const cell = (c) => (text(c).replace(/\s+×/g, "×").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")")) || [...new Set([...c.matchAll(/<img[^>]*alt="([^"]*)"/g)].map((x) => decode(x[1])).filter(Boolean))].join(", ");
    const flag = (r) => countryCode(decode((/class="flag"[^>]*>\s*(?:<a[^>]*>)?\s*<img[^>]*alt="([^"]*)"/.exec(r.join("")) || [])[1] || ""));
    out.push({ title: headingBefore(h, t.index) || "", columns: head.map(text), rows: body.filter((r) => r.length === head.length).map((r) => ({ cells: r.map(cell), cc: flag(r) })) });
  }
  return out.filter((t) => t.rows.length);
}

/** Everything the tournament page adds from Liquipedia beside the infobox and the prize table. */
export function parseTournamentMore(html) {
  const h = String(html || "").replace(/&#95;/g, "_");
  return { about: about(h), format: format(h), participants: participants(h), standings: standings(h), matches: matches(h), talent: talent(h) };
}
