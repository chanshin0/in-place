// The page: draws the board, and turns the organiser's presses into changes on it.
import { h, drawing, redraw, calm } from "../../js/dom.js";
import { say, dayName, dayShort, t } from "../../js/words.js";
import { print } from "../../js/art.js";
import { board, settings } from "./room.js";
import { nameOf, ROLES, RULES } from "./board.js";
import { DAYS, NIGHTS } from "./public.js";
import { CentreLine, CENTRE_SITE } from "./centre.js";
import { S } from "./strings.js";

const $ = (selector) => document.querySelector(selector);
/** A letter's number stays on one line: a word joiner follows its hyphen. */
const l = (value) => say(value, settings.lang).replace(/L-(?=\d)/g, "L-\u2060");
const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 13 Q8 15 10 20 Q13 9 21 4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;

/** Six walkers, close together. The first one looks back. */
const WALKERS = `<svg viewBox="0 0 330 120" aria-hidden="true" focusable="false"><path d="M0 96 Q70 54 150 74 T330 48 V120 H0Z" fill="#b8c2a4"/><path d="M0 108 Q90 84 190 94 T330 78 V120 H0Z" fill="#8d9f83"/>${[[96, 97, "#7a5a34"], [128, 95, "#3d5870"], [158, 94, "#6b4a5e"], [190, 93, "#4d6a55"], [220, 91, "#a06a3a"], [254, 88, "#1f4468"]].map(([x, y, fill], i) => `<g transform="translate(${x} ${y})"><path d="M-9 0 L-7 -14 Q-10 -32 0 -36 Q10 -32 7 -14 L9 0 L3 0 L0 -11 L-3 0Z" fill="${fill}"/><circle cx="${i === 5 ? -2 : 2}" cy="-43" r="6.5" fill="#e6c9a4"/><path d="M${i === 5 ? -10 : -6} -45 q8 -9 16 0z" fill="#22282e"/><path d="M11 -22 L15 1" stroke="#5a452c" stroke-width="2"/></g>`).join("")}</svg>`;

class Page {
  constructor() {
    this.busy = "";
    this.said = {};
    this.raw = {};
    this.ring = [];
    this.noticeSays = "";
    this.addSays = "";
    this.adding = { name: "", days: [], own: true };
    this.addOpen = false;
  }

  start() {
    board.on(() => this.draw());
    CentreLine.useWindow((open, signal) => this.askWindow(open, signal));
    $("#lang").addEventListener("click", () => { settings.setLang(settings.lang === "en" ? "ko" : "en"); this.fixed(); this.draw(); });
    $("#over").addEventListener("click", () => { Object.assign(this, new Page()); board.start(); $("#sheet").focus(); });
    $("#walkers").append(drawing(WALKERS));
    this.fixed();
    this.draw();
  }

  fixed() {
    document.documentElement.lang = settings.lang;
    document.title = l(S.title);
    for (const element of document.querySelectorAll("[data-t]")) element.textContent = l(S[element.dataset.t]);
    const other = $("#lang");
    other.textContent = settings.lang === "en" ? "한국어" : "English";
    other.lang = settings.lang === "en" ? "ko" : "en";
  }

  tell(words) { $("#live").textContent = l(words); }

  draw() {
    this.drawSheet();
    this.drawCentre();
    this.drawRules();
    this.drawNotice();
  }

  // ---------------------------------------------------------------- the sheet

  drawSheet() {
    const row = (line, i) => {
      const name = nameOf(line.name);
      const ruled = !line.struck && line.by !== line.name;
      return h("tr", { class: [line.struck && "struck", ruled && "held", this.ring.includes(i + 1) && "ringed"].filter(Boolean).join(" ") },
        h("td", { class: "number" }, String(i + 1)),
        h("th", { scope: "row" },
          h("span", { class: "hand who" }, l(name)),
          line.struck ? h("span", { class: "visually-hidden" }, ` ${l(S.struck)}`) : null,
          line.note ? h("span", { class: "hand note" }, l(line.note)) : null,
          ruled ? h("span", { class: "flag" }, l(S.writtenBy(nameOf(line.by)))) : null,
          h("span", { class: "row" },
            h("button", { type: "button", class: "plain", data: { f: `strike-${i}` }, "aria-label": `${l(line.struck ? S.restore : S.strike)}: ${l(name)}`, onclick: () => { this.ring = []; board.strike(i); } }, l(line.struck ? S.restore : S.strike)),
            ruled ? h("button", { type: "button", class: "plain", data: { f: `own-${i}` }, "aria-label": `${l(S.rewrite)}: ${l(name)}`, onclick: () => { this.ring = []; board.rewrite(i); $("#sheet").focus(); } }, l(S.rewrite)) : null)),
        DAYS.map((day) => h("td", { class: "tick" }, line.days.includes(day)
          ? [drawing(TICK), h("span", { class: "visually-hidden" }, l(S.yes))]
          : [h("span", { "aria-hidden": "true" }, "–"), h("span", { class: "visually-hidden" }, l(S.no))])));
    };
    const region = $("#sheet");
    redraw(region,
      h("h2", { id: "sheet-title", class: "hand" }, l(S.sheetTitle)),
      h("p", { class: "small" }, l(S.sheetHelp)),
      h("table", {},
        h("thead", {}, h("tr", {}, h("td", {}), h("th", { scope: "col" }, l(S.name)), DAYS.map((day) => h("th", { scope: "col" }, this.shortDay(day))))),
        h("tbody", {}, board.lines.map(row)),
        h("tfoot", {}, h("tr", {}, h("td", {}), h("th", { scope: "row" }, l(S.counted)), DAYS.map((day) => h("td", { class: "sum" }, String(board.count(day).people)))))),
      this.addForm());
  }

  /** The day in two short pieces, so a narrow column breaks where a person would. */
  shortDay(day) {
    const [first, last] = l(dayShort(day)).split(" ");
    const pieces = settings.lang === "ko" ? [`${Number(day.slice(5, 7))}월 ${first}`, `(${last})`] : [first, `${last} May`];
    return pieces.map((piece, i) => [i ? " " : "", h("span", { class: "piece" }, piece)]);
  }

  addForm() {
    const draft = this.adding;
    const redrawNot = (change) => (event) => change(event.target);
    const details = h("details", { class: "add", open: this.addOpen },
      h("summary", { data: { f: "add" } }, l(S.add)),
      h("form", { onsubmit: (event) => { event.preventDefault(); this.addLine(); } },
        h("label", {}, l(S.addName), h("input", { name: "name", maxlength: "20", autocomplete: "off", value: draft.name, data: { f: "add-name" }, oninput: redrawNot((field) => { draft.name = field.value; }) })),
        h("fieldset", {}, h("legend", {}, l(S.addDays)), DAYS.map((day) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: draft.days.includes(day), data: { f: `add-${day}` }, onchange: redrawNot((field) => { draft.days = field.checked ? [...draft.days, day] : draft.days.filter((one) => one !== day); }) }), this.shortDay(day)))),
        h("fieldset", {}, h("legend", {}, l(S.addHand)), [[true, S.addOwn], [false, S.addOther]].map(([own, words]) => h("label", { class: "check" }, h("input", { type: "radio", name: "hand", checked: draft.own === own, data: { f: `add-own-${own}` }, onchange: () => { draft.own = own; } }), l(words)))),
        h("button", { class: "button", data: { f: "add-do" } }, l(S.addDo)),
        this.addSays ? h("p", { class: "says", role: "alert" }, l(this.addSays)) : null));
    details.addEventListener("toggle", () => { this.addOpen = details.open; });
    return details;
  }

  addLine() {
    const { name, days, own } = this.adding;
    this.ring = [];
    const made = board.addLine({ name, days, ownHand: own });
    this.addSays = made.ok ? "" : made.reason;
    if (made.ok) this.adding = { name: "", days: [], own: true };
    this.drawSheet();
  }

  /** Show where a number was read: ring the lines it was counted from. */
  showLines(numbers) {
    this.ring = numbers;
    this.drawSheet();
    const first = $("#sheet tr.ringed") || $("#sheet");
    first.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    $("#sheet").focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- the centre

  drawCentre() {
    redraw($("#centre"),
      h("h2", { id: "centre-title" }, l(S.centreTitle)),
      h("p", { class: "small" }, l(S.centreHelp)),
      h("ol", { class: "slips" }, DAYS.map((day) => this.slip(day))));
  }

  slip(day) {
    const { people, numbers, ruling } = board.count(day);
    const { status, reply, letter } = board.centreSaid(day);
    const working = this.busy === day;
    const button = (key, words, strong, press) => h("button", { type: "button", class: `button${strong ? " strong" : ""}`, disabled: Boolean(this.busy), data: { f: `${key}-${day}` }, "aria-label": `${l(words)} ${l(dayName(day))}`, onclick: press }, l(words));
    const open = status === "open" || status === "letter-for-other-number";
    const asked = Boolean(reply || letter);
    return h("li", { class: `slip is-${status}` },
      h("h3", {}, l(dayName(day))),
      people
        ? h("p", { class: "facts" }, l(S.forPeople(people)), " ", h("button", { type: "button", class: "receipt", data: { f: `from-${day}` }, onclick: () => this.showLines(numbers) }, l(S.from(numbers))))
        : h("p", { class: "facts" }, l(S.nobody)),
      ruling.status === "held" ? h("p", { class: "says" }, l(ruling.rules[0].words), ` (${l(ROLES[ruling.rules[0].by])})`) : null,
      status !== "not-asked" ? h("p", { class: "answer" }, l(board.centreWords(day))) : null,
      status === "refused" && reply.reason ? h("p", { class: "small" }, l(S.itSays), " ", h("q", { lang: "en" }, reply.reason)) : null,
      working ? h("p", { class: "says" }, l(this.said[day] || S.asking)) : this.said[day] ? h("p", { class: "says" }, l(this.said[day])) : null,
      people ? h("div", { class: "row" },
        status === "letter" || status === "open" ? null : button("ask", asked ? S.askAgain : S.ask, !open && status !== "full" && status !== "refused", () => this.ask(day)),
        open ? button("write", letter ? S.writeAgain : S.write, true, () => this.write(day)) : null,
        asked ? button("notice", S.makeNotice, status === "letter", () => this.draftNotice(day)) : null,
        letter ? h("a", { href: CENTRE_SITE, data: { f: `see-${day}` } }, l(S.goSee)) : null) : null,
      this.raw[day] ? h("details", { class: "raw" }, h("summary", { data: { f: `raw-${day}` } }, l(S.raw)), h("pre", { lang: "en", tabindex: "0" }, this.raw[day])) : null);
  }

  /** Call the centre, keep its reply on the board, and show exactly what crossed over. */
  async call(day, action, waitingWords) {
    const args = { arrive: day, nights: NIGHTS, people: board.count(day).people };
    this.busy = day;
    this.said[day] = waitingWords;
    this.drawCentre();
    let result = null;
    let failure = "";
    try { result = await CentreLine.call(action, args); } catch (error) { failure = String(error.message || error); }
    this.busy = "";
    this.said[day] = "";
    this.raw[day] = `→ ${action} ${JSON.stringify(args)}\n← ${failure || JSON.stringify(result, null, 2)}`;
    if (failure) this.said[day] = /outcome unknown/.test(failure) ? S.closed : /not started/.test(failure) ? S.notLeft : S.noAnswer;
    else if (!board.heard(action, args, result)) this.said[day] = S.notLeft;
    this.drawCentre();
    this.tell(this.said[day] || board.centreWords(day));
    this.keepPlace(day);
  }

  /** The pressed button may be gone. Put the focus on the next one on the same slip. */
  keepPlace(day) {
    if (document.activeElement && document.activeElement !== document.body) return;
    $(`#centre [data-f="write-${day}"], #centre [data-f="notice-${day}"], #centre [data-f="ask-${day}"]`)?.focus({ preventScroll: true });
  }

  ask(day) { return this.call(day, "check_open_dates", S.asking); }
  write(day) { return this.call(day, "request_stay", S.windowOpen); }

  /** Before each message: where it goes and what is in it. Never the key. */
  askSending({ host, model, words, earlier }) {
    return new Promise((resolve) => {
      let agreed = false;
      const line = (label, value) => h("p", {}, h("span", { class: "small" }, `${l(label)}: `), h("b", {}, value));
      const dialog = h("dialog", { class: "ask", "aria-labelledby": "send-title" },
        h("h2", { id: "send-title", tabindex: "-1", autofocus: true }, l(S.sendTitle)),
        line(S.sendTo, host), line(S.sendModel, model || "-"), line(S.sendWords, `“${words}”`), line(S.sendHistory, String(earlier)),
        h("p", {}, l(S.sendMore)),
        h("div", { class: "row" },
          h("button", { type: "button", class: "button strong", onclick: () => { agreed = true; dialog.close(); } }, l(S.sendOk)),
          h("button", { type: "button", class: "button", onclick: () => dialog.close() }, l(S.sendNo))));
      dialog.addEventListener("close", () => { dialog.remove(); resolve(agreed); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  /** An agent's letter needs a person's click before the centre's window can open. */
  askWindow(open, signal) {
    return new Promise((resolve, reject) => {
      let popup = null;
      const says = h("p", { class: "says", role: "alert" });
      const dialog = h("dialog", { class: "ask", "aria-labelledby": "ask-title" },
        h("h2", { id: "ask-title", tabindex: "-1", autofocus: true }, l(S.openTitle)),
        h("p", {}, l(S.openText)), says,
        h("div", { class: "row" },
          h("button", { type: "button", class: "button strong", onclick: () => { popup = open(); if (popup) dialog.close(); else says.textContent = l(S.blocked); } }, l(S.openDo)),
          h("button", { type: "button", class: "button", onclick: () => dialog.close() }, l(S.openNo))));
      dialog.addEventListener("close", () => {
        dialog.remove();
        if (popup) resolve(popup);
        else reject(new Error("Action window cancelled; action not started."));
      });
      signal?.addEventListener("abort", () => dialog.close(), { once: true });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  // ---------------------------------------------------------------- rules and notice

  drawRules() {
    redraw($("#rules"),
      h("h2", { id: "rules-title" }, l(S.rulesTitle)),
      h("ul", {}, RULES.map((rule) => h("li", {}, h("span", { class: "hand" }, l(rule.words)), h("span", { class: "small" }, l(ROLES[rule.by]))))));
  }

  draftNotice(day) {
    this.noticeSays = "";
    const made = board.draftNotice(day);
    if (!made.ok) { this.said[day] = made.reason; this.drawCentre(); return; }
    this.tell(S.draft);
    $("#notice").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    $("#notice").focus({ preventScroll: true });
  }

  drawNotice() {
    const { draft, pinned } = board;
    const lines = (payload) => h("div", { class: "hand letter" }, payload.lines.map((line) => h("p", {}, l(line))));
    const parts = [h("h2", { id: "notice-title" }, l(S.noticeTitle))];
    if (!draft && !pinned) parts.push(h("p", { class: "small" }, l(S.noticeNone)));
    if (draft) {
      const held = draft.ruling?.status === "held" ? draft.ruling.rules[0] : null;
      parts.push(h("article", { class: "draft" },
        h("p", { class: "tag" }, l(S.draft)),
        lines(draft.payload),
        pinned ? h("p", { class: "small" }, l(S.replaces), " ", l(dayName(pinned.day)), ".") : null,
        held ? h("p", { class: "says" }, l(S.held), " ", l(held.words), ` (${l(ROLES[held.by])})`) : null,
        this.noticeSays ? h("p", { class: "says", role: "alert" }, l(this.noticeSays)) : null,
        h("div", { class: "row" },
          held ? null : h("button", { type: "button", class: "button seal", data: { f: "seal" }, onclick: (event) => this.press(draft, event) }, l(S.seal)),
          h("button", { type: "button", class: "button", data: { f: "tear" }, onclick: () => { this.noticeSays = ""; board.tear(); $("#notice").focus(); } }, l(S.tear)))));
    }
    if (pinned && !draft) {
      const away = pinned.cannot || [];
      const names = { ...t(away.map((name) => nameOf(name).en).join(" and "), away.map((name) => nameOf(name).ko).join(", ")), many: away.length > 1 };
      parts.push(h("article", { class: "up" },
        lines(pinned),
        h("p", { class: "signed" }, drawing(settings.lang === "ko" ? print("다미", "확인") : print("DAMI", "SEEN")), h("span", {}, l(S.pinnedBy))),
        board.pinnedIsStale() ? h("p", { class: "says" }, l(S.stale)) : h("p", { class: "after" }, l(S.after), " ", away.length ? l(S.afterTell(names)) : null)));
    }
    redraw($("#notice"), ...parts);
  }

  press(draft, event) {
    const result = board.press(draft.id, draft.version, event);
    this.noticeSays = result.ok ? "" : S.refused;
    this.drawNotice();
    if (result.ok) { this.tell(S.pinnedBy); $("#notice").focus({ preventScroll: true }); }
  }
}

export const page = new Page();
page.start();
