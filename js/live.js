// The papers and the screen in the picture were written before the visitor came. This writes on
// them what has changed since, so the picture never says something else than the open tool.
import { ROOM, PAPERS } from "./room-map.js";
import { STAFF, POSTS, ROLES, WEEK, morning } from "./world.js";
import { S } from "./strings.js";
import { t, dayName, daysCount } from "./words.js";

const START = morning();
const SVG = "http://www.w3.org/2000/svg";
/** The size each paper was drawn at: the numbers of art/textures/sheets.html. */
const SIZE = { screen: [1280, 800], week: [1500, 1130], slip: [900, 1160] };

function make(name, attributes, ...inside) {
  const one = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) one.setAttribute(key, value);
  one.append(...inside.filter(Boolean));
  return one;
}

const words = (x, y, size, text, more = {}) => make("text", { x, y, "font-size": size, ...more }, String(text));

/** A paper seen from the camera is close to a leaning rectangle: three corners place it. */
function lay(frame, paper, ...inside) {
  const [w, h] = SIZE[paper];
  const [k, l] = frame === "wide" ? [24, 11] : [11.25, 17.5];
  const [a, b, c, d] = PAPERS[frame][paper].map(([x, y]) => [x * k, y * l]);
  const along = [(b[0] - a[0] + c[0] - d[0]) / 2 / w, (b[1] - a[1] + c[1] - d[1]) / 2 / w];
  const down = [(d[0] - a[0] + c[0] - b[0]) / 2 / h, (d[1] - a[1] + c[1] - b[1]) / 2 / h];
  const middle = [0, 1].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4);
  const at = [0, 1].map((i) => middle[i] - along[i] * w / 2 - down[i] * h / 2);
  return make("g", { class: `on-${paper}`, transform: `matrix(${[...along, ...down, ...at].map((n) => n.toFixed(5)).join(" ")})` }, ...inside);
}

/** The whole screen again, with the ledger as it stands. */
function screen(state, l) {
  const columns = [[20, "start"], [230, "start"], [896, "end"], [1056, "end"], [1260, "end"]];
  const line = (values, y) => values.map((value, i) => words(columns[i][0], y, 54, value, { "text-anchor": columns[i][1] }));
  const heads = ["A", "B", "C", "D", "E"].map((column) => l(S.ledgerCols[column]));
  const parts = [make("rect", { width: 1280, height: 800, fill: "#fdfdfa" }), make("rect", { width: 1280, height: 86, fill: "#2f7759" }), words(28, 64, 56, l(S.ledgerName), { class: "title" }), make("rect", { y: 86, width: 1280, height: 119, fill: "#e6eee6" }), ...line(heads, 165)];
  state.ledger.forEach((row, i) => {
    const y = 205 + i * 119;
    const job = row.who === "maru" ? POSTS.grounds : STAFF[row.who].role;
    if (row.who === "yeoul") parts.push(make("rect", { y, width: 1280, height: 119, fill: "#fff0bd" }));
    parts.push(make("path", { d: `M0 ${y}H1280`, stroke: "#c3cfc5", "stroke-width": 3 }), ...line([l(STAFF[row.who].name), l(job), row.given, row.used, row.given - row.used], y + 79));
  });
  return parts;
}

/** A square of the week that is no longer true is marked and struck; an empty one is filled in. */
function week(state, l) {
  const posts = Object.keys(POSTS);
  const wide = 1412 / (posts.length + 1);
  const parts = [];
  WEEK.forEach((day, row) => posts.forEach((post, column) => {
    const [was, now] = [START.schedule[day][post], state.schedule[day][post]];
    if (was === now) return;
    const x = 44 + wide * (column + 1);
    const y = 260 + row * 104;
    parts.push(make("rect", { x: x + 4, y: y + 4, width: wide - 8, height: 96, fill: "#ffd95e", class: "marker" }));
    if (was) parts.push(make("path", { d: `M${x + 24} ${y + 66}L${x + wide - 24} ${y + 40}`, stroke: "#1d2b39", "stroke-width": 12, "stroke-linecap": "round" }));
    else parts.push(words(x + wide / 2, y + 80, 86, l(STAFF[now.replace("away:", "")].name), { "text-anchor": "middle", class: "pen" }));
  }));
  return parts;
}

/** The slip on top of the binder, written out again when its line has been taken back. */
function slip(state, l) {
  const was = START.binder.find((one) => one.struck);
  const now = state.binder.find((one) => one.id === was.id);
  if (!now || now.struck) return [];
  const lines = [`${l(STAFF[now.who].name)}, ${l(STAFF[now.who].role)}`, l(dayName(now.from)), l(daysCount(now.days))];
  return [make("rect", { width: 900, height: 1160, fill: "#f1efe9" }), words(70, 190, 126, l(S.leaveSlip), { class: "pen" }), ...lines.map((one, i) => words(70, 340 + i * 142, 100, one, { class: "pen" }))];
}

/** Whether the two open pages of the notebook still read as they did. */
const pagesChanged = (state) => WEEK.slice(0, 2).some((day) => JSON.stringify(state.guestbook[day]) !== JSON.stringify(START.guestbook[day]));

export function live(state, l) {
  return ["wide", "tall"].map((frame) => {
    const art = make("svg", { viewBox: frame === "wide" ? "0 0 2400 1100" : "0 0 1125 1750", class: frame === "wide" ? "wide" : "narrow" },
      lay(frame, "screen", ...screen(state, l)), lay(frame, "week", ...week(state, l)), lay(frame, "slip", ...slip(state, l)));
    return art;
  });
}

/** What was written in the notebook has changed, and its curved pages cannot be written on
 * again: they go out of focus, so that no old line can be read there. */
export function hazy(state) {
  if (!pagesChanged(state)) return [];
  return ["wide", "tall"].flatMap((frame) => ["pagel", "pager"].map((page) => {
    const one = document.createElement("i");
    one.className = `haze ${frame === "wide" ? "wide" : "narrow"}`;
    one.style.clipPath = `polygon(${PAPERS[frame][page].map(([x, y]) => `${x}% ${y}%`).join(",")})`;
    return one;
  }));
}

/** The middle of the pad's sheet, in percent of the picture: where the pencil line starts. */
export function padSpot(frame) {
  const corners = PAPERS[frame].request;
  return [0, 1].map((i) => corners.reduce((sum, corner) => sum + corner[i], 0) / 4);
}
export { ROOM };
