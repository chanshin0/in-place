// Writes on every paper and screen in the pictures, in both languages, and turns each into a PNG
// that Blender can use: art/out/textures/en/*.png and ko/*.png. The words are the page's own data.
//   PLAYWRIGHT=<folder that holds playwright-core> node art/textures/shoot.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dayName, dayShort, daysCount, t } from "../../js/words.js";
import { STAFF, POSTS, WEEK, DAY_TAGS, TOOLS, ERRANDS, morning } from "../../js/world.js";
import { S } from "../../js/strings.js";
import { Board, nameOf } from "../../walking-club/js/board.js";
import { DAYS } from "../../walking-club/js/public.js";

const { chromium } = createRequire(`${process.env.PLAYWRIGHT || process.cwd()}/x.js`)("playwright-core");
const start = morning();

const MAP = `<svg viewBox="0 0 1100 820"><g fill="none" stroke="#9db08c" stroke-width="7"><path d="M150 420Q230 150 520 210T900 420 640 690 150 420"/><path d="M250 420Q320 240 520 290T790 430 600 600 250 420"/><path d="M360 420Q400 330 520 360T670 440 560 510 360 420"/></g><path d="M60 760Q240 600 330 640T560 560 760 420 1040 110" fill="none" stroke="#c0713a" stroke-width="12" stroke-dasharray="30 20"/><circle cx="1040" cy="110" r="26" fill="#1f4468"/><path d="M0 150Q300 60 420 0" fill="none" stroke="#7fa6bd" stroke-width="22"/></svg>`;

function papers(lang) {
  const l = (value) => String(value?.[lang] ?? value);
  const sheet = (id, body, kind = "", style = "") => `<div class="t ${kind}" id="${id}" style="${style}">${body}</div>`;
  const cells = (list, kind = "") => list.map((one) => `<td class="${kind}">${one}</td>`).join("");
  const posts = { ...POSTS, walk: t("Forest walk", "숲길 걷기") };

  const week = WEEK.map((day) => `<tr class="${DAY_TAGS[day] ? "g" : ""}"><th>${l(dayShort(day))}</th>${cells(Object.keys(posts).map((post) => (start.schedule[day][post] ? l(STAFF[start.schedule[day][post]].name) : "")))}</tr>`);
  const schedule = `<h1>${l(TOOLS.schedule.name)}, ${l(t("April", "4월"))}</h1><table><tr><th></th>${Object.values(posts).map((one) => `<th class="post">${l(one)}</th>`).join("")}</tr>${week.join("")}</table>`;

  const heads = ["A", "B", "C", "D", "E"].map((c) => `<td class="${c > "B" ? "n" : ""}">${l(S.ledgerCols[c])}</td>`).join("");
  const rows = start.ledger.map((line) => `<tr class="${line.who === "yeoul" ? "me" : ""}">${cells([l(STAFF[line.who].name), l(line.who === "maru" ? POSTS.grounds : STAFF[line.who].role)])}${cells([line.given, line.used, line.given - line.used], "n")}</tr>`);
  const ledger = `<div class="bar">${l(TOOLS.ledger.name)}</div><table><tr class="h">${heads}</tr>${rows.join("")}</table>`;

  const struck = start.binder.find((one) => one.struck);
  const other = start.binder.find((one) => one.who === struck.who && !one.struck);
  const slip = (one) => `<h1>${l(S.leaveSlip)}</h1><p>${l(STAFF[one.who].name)}, ${l(STAFF[one.who].role)}</p><p>${l(dayName(one.from))}</p><p>${l(daysCount(one.days))}</p>`;
  const page = (date) => `<b>${l(dayName(date))}</b>${start.guestbook[date].map((line) => `<p>${l(line.text)}</p>`).join("")}`;
  const post = (id) => start.board.find((one) => one.id === id);
  const note = (id) => `<b>${l(post(id).title)}</b>${l(post(id).body)}`;

  const club = new Board();
  const signed = club.lines.map((line) => `<tr class="${line.struck ? "gone" : ""}"><td>${l(nameOf(line.name))}</td>${cells(DAYS.map((day) => (line.days.includes(day) ? "O" : "–")), "v")}</tr>`);
  const signup = `<h1>${l(t("Two nights in May.<br>Write your own name!", "5월에 두 밤.<br>이름은 직접!"))}</h1><table><tr><td></td>${cells(DAYS.map((day) => Number(day.slice(8))), "v")}</tr>${signed.join("")}</table>`;

  return [
    sheet("schedule", schedule),
    sheet("ledger", ledger),
    sheet("slip", `${slip(struck)}<i class="x"></i><small>${l(struck.remark)}</small>`, "slip"),
    sheet("slip2", slip(other), "slip"),
    sheet("schedule-far", schedule, "far"),
    sheet("ledger-far", ledger, "far"),
    sheet("slip-far", slip(struck), "slip far"),
    sheet("pagel", page(WEEK[0]), "page"),
    sheet("pager", page(WEEK[1]), "page"),
    sheet("pad", l(ERRANDS[0].ask)),
    sheet("note1", note("n12"), "note", "background:#f8e7ab"),
    sheet("note2", note("n90"), "note", "background:#d5e4d3"),
    sheet("signup", signup),
    sheet("clubnote", l(t("Four at most,<br>so nobody walks at the back alone.", "한 번에 네 명까지.<br>뒤에서 혼자 걷는 사람이 없게."))),
    sheet("map", MAP),
    ...["lanterns", "kimchi", "azalea", "bell", "moon"].map((id) => sheet(`p-${id}`, `<img alt="" src="../out/photo-${id}.png">`, "photo")),
  ].join("\n");
}

const browser = await chromium.launch({ channel: "chrome", args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1700 } });
for (const lang of ["en", "ko"]) {
  const out = fileURLToPath(new URL(`../out/textures/${lang}/`, import.meta.url));
  mkdirSync(out, { recursive: true });
  await page.goto(new URL("sheets.html", import.meta.url).href);
  await page.evaluate(([html, one]) => { document.documentElement.lang = one; document.body.innerHTML = html; }, [papers(lang), lang]);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((one) => one.decode())]));
  for (const sheet of await page.$$(".t")) await sheet.screenshot({ path: `${out}${await sheet.getAttribute("id")}.png` });
}
await browser.close();
