// The page: the front desk scene, the errands, the pad you write on, the answers with
// their receipts, the open tool beside them, and the way out to the guest.
import { desk, colleague, settings, storage } from "./morning.js";
import { LETTER_KEY } from "./desk.js";
import { h, drawing, redraw, calm, wait } from "./dom.js";
import { say, t, addDays, dayName, daysCount } from "./words.js";
import { TODAY, VISITOR, STAFF, ROLES, TOOLS, ERRANDS, NOTE_TOPICS } from "./world.js";
import { S, FINISH } from "./strings.js";
import { CENTRE, FIRST_DAY, roomsOn } from "./public-facts.js";
import { errandFor } from "./colleague.js";
import { Sheets } from "./sheets.js";
import { endingLines, whatWasDone } from "./ending.js";
import { lights, porch, PHOTOS, SEAL, picture, lit, print } from "./art.js";
import { ROOM, live, hazy, padSpot } from "./live.js";

const $ = (selector) => document.querySelector(selector);
const MOST_ANSWERS = 8;
/** Requests that only look something up can be asked again when a tool changes. */
const LAST_KEY = "in-place:last";
const ASK_AGAIN = ["leave-left", "duty", "rules"];

class DeskApp {
  constructor() {
    this.desk = desk;
    this.answers = [];
    this.view = { tool: "", page: "", from: null };
    this.sheets = new Sheets(this);
    this.byHand = "";
    this.form = "";
    this.said = "";
    this.model = null;
    this.listener = "list";
    this.busy = "";
    this.quiet = false;
    this.count = 0;
  }

  l(value) { return say(value, settings.lang); }

  start() {
    this.drawScene();
    this.fixedWords();
    this.desk.on((event) => this.heard(event));
    this.bringBackLast();
    this.collectLetters();
    for (const draft of this.desk.seals.list().filter((one) => one.status === "draft").slice(-4)) {
      if (!this.answers.some((answer) => answer.draft === draft.id)) this.putAnswer({ intent: "waiting", main: draft.kind === "stay" ? S.letter : S.wasWaiting, lines: [], receipts: draft.receipts, offers: [], draft: draft.id, opened: [], request: {} });
    }
    this.drawAll();
    $("#lang").addEventListener("click", () => this.setLang(settings.lang === "en" ? "ko" : "en"));
    $("#over").addEventListener("click", () => this.askOver());
    addEventListener("storage", (event) => { if (event.key === LETTER_KEY) this.collectLetters(); });
    addEventListener("focus", () => this.collectLetters());
    addEventListener("resize", () => this.drawTrace());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.view.tool && !document.querySelector("dialog[open]")) this.closeTool();
    });
    $("#sheet").addEventListener("scroll", () => this.hintMore(), { passive: true });
    window.addEventListener("resize", () => this.hintMore());
    document.fonts?.ready.then(() => this.drawTrace());
  }

  setLang(lang) {
    settings.setLang(lang);
    this.fixedWords();
    document.querySelectorAll("#scene .light-1, #scene .light-2").forEach((old) => old.remove());
    this.passTime();
    this.drawAll();
    if (!$("#ending").hidden) this.drawEnding();
  }

  fixedWords() {
    document.documentElement.lang = settings.lang;
    document.title = this.l(S.title);
    for (const element of document.querySelectorAll("[data-t]")) element.textContent = this.l(S[element.dataset.t]);
    const other = $("#lang");
    other.textContent = settings.lang === "en" ? "한국어" : "English";
    other.lang = settings.lang === "en" ? "ko" : "en";
  }

  drawAll() {
    this.labelScene();
    this.drawMemo();
    this.drawPad();
    this.drawAnswers();
    this.drawTold();
    this.drawSheet();
  }

  // ---------------------------------------------------------------- what the desk says

  heard(event) {
    if (event.type === "open" && event.by === "colleague" && this.model?.running) this.addStop(event);
    if (["open", "errand", "sealed"].includes(event.type)) this.passTime();
    if (event.type === "change") {
      this.askAgain();
      this.writeOver();
      this.drawAnswers();
      this.drawSheet();
      this.drawMemo();
      if (event.tool === "notes") this.drawTold();
    }
    if (event.type === "draft") this.drawAnswers();
    if (event.type === "sealed") {
      this.askAgain();
      this.drawAll();
    }
    if (event.type === "errand") { this.drawMemo(); this.labelScene(); }
    if (event.type === "reset") { sessionStorage.removeItem(LAST_KEY); location.reload(); }
  }

  /** When a tool changed under an answer, read it again and keep the old words, struck out. */
  askAgain() {
    this.quiet = true;
    for (const answer of this.answers) {
      if (!ASK_AGAIN.includes(answer.intent)) continue;
      const moved = answer.receipts.some((one) => this.desk.recheck(one).status !== "same");
      if (!moved) continue;
      const fresh = colleague.work(answer.request);
      const before = answer.before || answer.main;
      Object.assign(answer, fresh, { before: this.l(before) === this.l(fresh.main) ? "" : before });
      this.announce(`${this.l(S.reread)} ${this.l(fresh.main)}`);
    }
    this.keepLast();
    this.quiet = false;
  }

  announce(text) { $("#live").textContent = text; }

  collectLetters() {
    const known = new Set(this.desk.seals.list().map((draft) => draft.id));
    if (!this.desk.collectLetters()) return;
    for (const draft of this.desk.seals.list()) {
      if (!known.has(draft.id)) this.putAnswer({ intent: "letter", main: S.letter, lines: [], receipts: [], offers: [], draft: draft.id, opened: [], request: {} });
    }
    this.announce(this.l(S.letter));
    this.drawAnswers();
  }

  // ---------------------------------------------------------------- the scene

  /** The room is one picture. Each tool in it is a real button, laid over its outline. */
  drawScene() {
    const thing = (id, act) => h("button", { type: "button", class: `thing thing-${id}`, id: `thing-${id}`, style: place(id), onclick: act }, drawing(lit(ROOM.wide[id]), "lit wide"), drawing(lit(ROOM.tall[id]), "lit narrow"), h("span", { class: "tag" }));
    const place = (id) => ["wide", "tall"].map((frame) => { const { x, y, w, h: tall } = ROOM[frame][id]; return `--${frame}: ${y}% auto auto ${x}%; --${frame}-w: ${w}%; --${frame}-h: ${tall}%`; }).join("; ");
    $("#scene .picture").append(
      thing("door", () => this.leave()),
      ...["schedule", "board", "guestbook", "binder", "ledger"].map((id) => thing(id, () => this.openTool(id))),
      thing("pad", () => { $("#pad").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" }); $("#say").focus({ preventScroll: true }); }),
      h("div", { class: "trace", id: "trace", "aria-hidden": "true" }));
    $("#thing-door").before(h("div", { class: "live", id: "live-papers", "aria-hidden": "true" }));
    this.passTime();
  }

  /**
   * The morning moves one step for each tool opened and each errand crossed off, and for
   * nothing else. The later lights are the same picture, laid over the first. Each is laid
   * on whole: half of one would leave two suns in the door.
   */
  passTime() {
    const { log, done } = this.desk.state;
    const steps = new Set(log.filter((entry) => entry.act === "open").map((entry) => entry.tool)).size + Object.values(done).filter(Boolean).length;
    const now = Math.min(2, steps * 0.4);
    $("#desk-view").style.setProperty("--hour", now);
    for (const nth of [1, 2]) {
      const show = Math.round(now) >= nth ? 1 : 0;
      let layer = $(`#scene .light-${nth}`);
      if (!layer && !show) continue;
      if (!layer) {
        layer = lights(nth, settings.lang);
        $("#live-papers").before(layer);
      }
      const image = layer.querySelector("img");
      image.decode().then(() => { layer.style.opacity = show; }, () => { /* The earlier light stays. */ });
    }
  }

  labelScene() {
    this.writeOver();
    const next = ERRANDS.find((errand) => !this.desk.state.done[errand.id]);
    $("#scene").setAttribute("aria-label", this.l(S.sceneLabel));
    for (const id of Object.keys(TOOLS)) {
      const thing = $(`#thing-${id}`);
      thing.querySelector(".tag").textContent = this.l(TOOLS[id].name);
      thing.setAttribute("aria-expanded", String(this.view.tool === id));
      thing.classList.toggle("lifted", this.view.tool === id);
      thing.classList.toggle("wanted", next?.tools[0] === id);
    }
    $("#thing-door .tag").textContent = this.l(S.go);
    $("#thing-door").title = this.l(S.waiting);
    $("#thing-pad .tag").textContent = this.l(S.colleague);
    $("#thing-pad").classList.add("wanted");
  }

  /** The papers in the picture say what the tools say now. */
  writeOver() {
    $("#live-papers").replaceChildren(...live(this.desk.state, (value) => this.l(value)), ...hazy(this.desk.state));
  }

  /** Pencil marks: a line from the pad to each tool, numbered in the order it was opened. */
  drawTrace(stops = this.stops || []) {
    this.stops = stops;
    const layer = $("#trace");
    const box = layer.getBoundingClientRect();
    if (!stops.length || !box.width) { layer.replaceChildren(); return; }
    // The line starts at the top edge of the pad's sheet, above the writing. It ends beside a tool, never on what is written there.
    const [padX, padY] = padSpot(innerWidth <= 640 ? "tall" : "wide");
    const beside = (id) => {
      const place = $(`#thing-${id}`).getBoundingClientRect();
      const [left, right] = [place.left - box.left, place.right - box.left];
      const phone = innerWidth <= 640; // there the free wall and desk are to the left of the tools
      const room = phone ? 18 : 24;
      const onLeft = phone ? left > room * 2 : right + room * 2 >= box.width;
      return [onLeft ? left - room : right + room, place.top - box.top + place.height * 0.3];
    };
    const points = [[padX * box.width / 100, padY * box.height / 100], ...stops.map((stop) => beside(stop.tool))];
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    const marks = [];
    const seen = {};
    points.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = points[i];
      const line = document.createElementNS(svg.namespaceURI, "path");
      const lift = Math.min(60, Math.abs(x - fromX) * 0.25 + 14);
      line.setAttribute("d", `M${fromX} ${fromY} Q${(fromX + x) / 2} ${Math.min(fromY, y) - lift} ${x} ${y}`);
      line.setAttribute("pathLength", "1");
      if (i === points.length - 2) line.setAttribute("class", "last");
      svg.append(line);
      const { tool } = stops[i];
      const nth = seen[tool] || 0;
      seen[tool] = nth + 1;
      marks.push(h("span", { class: "mark", style: `left:${x}px;top:${y + nth * 30}px` }, String(i + 1)));
    });
    layer.replaceChildren(svg, ...marks);
  }

  addStop(event) {
    const last = this.stops?.[this.stops.length - 1];
    if (last?.tool === event.tool) return;
    this.busy = `${this.l(S.looking)} ${this.l(TOOLS[event.tool].name)}`;
    this.drawTrace([...(this.stops || []), { tool: event.tool, place: event.place }]);
    this.drawBusy();
  }

  // ---------------------------------------------------------------- the errands

  drawMemo() {
    const { done } = this.desk.state;
    const first = ERRANDS.find((errand) => !done[errand.id]);
    // One strong button at a time: while an answer waits for its next step, that step has it.
    const [now] = this.answers;
    const lead = !now || (now.errand && done[now.errand]) ? "button strong" : "button";
    redraw($("#memo"),
      h("h2", { id: "memo-title" }, this.l(S.memo)),
      h("ol", { class: "errands" }, ERRANDS.map((errand) => {
        const finished = Boolean(done[errand.id]);
        const open = this.byHand === errand.id;
        return h("li", { class: finished ? "finished" : errand === first ? "next" : "" },
          h("label", { class: "errand-text" },
            h("input", { type: "checkbox", checked: finished, "aria-label": `${this.l(S.cross)}: ${this.l(errand.text)}`, title: this.l(finished ? S.crossed : S.cross), data: { f: `tick-${errand.id}` }, onchange: (event) => this.desk.crossOff(errand.id, event.target.checked) }),
            h("span", {}, this.l(errand.text))),
          h("div", { class: "errand-acts" },
            finished ? "" : h("button", { type: "button", class: errand === first ? lead : "button", data: { f: `ask-${errand.id}` }, onclick: () => this.askWords(this.l(errand.ask), "picked"), "aria-label": errand === first ? null : `${this.l(S.ask)}: ${this.l(errand.text)}` }, this.l(errand === first ? S.ask : S.askShort)),
            finished ? "" : h("button", { type: "button", class: "quiet", "aria-expanded": String(open), data: { f: `hand-${errand.id}` }, onclick: () => { this.byHand = open ? "" : errand.id; this.drawMemo(); } }, this.l(S.byHand)),
            ),
          open && !finished ? h("div", { class: "hand-path" }, h("p", {}, this.l(S.handPath)), h("ol", {}, errand.tools.map((tool) => h("li", {}, h("button", { type: "button", class: "quiet", data: { f: `go-${errand.id}-${tool}` }, onclick: () => this.openTool(tool, this.handPage(errand.id, tool)) }, this.l(TOOLS[tool].name)))))) : "");
      })),
      h("p", { class: "small memo-foot" }, this.l(S.memoFoot)));
  }

  handPage(errand, tool) {
    if (errand === "left" && tool === "binder") return "yeoul";
    if (errand === "note" && tool === "guestbook") return "2027-04-24";
    return "";
  }

  // ---------------------------------------------------------------- the pad

  drawPad() {
    const pick = (label, act) => h("button", { type: "button", class: "chip", onclick: act }, this.l(label));
    const request = (intent, slots, heard) => ({ intent, slots, heard });
    const useModel = this.model && this.listener === "model";
    redraw($("#pad"),
      h("h2", { id: "pad-title" }, this.l(S.padTitle)),
      h("form", { class: "say", onsubmit: (event) => { event.preventDefault(); this.askWords($("#say").value, "words"); } },
        h("label", { class: "visually-hidden", for: "say" }, this.l(S.padLabel)),
        h("textarea", {
          id: "say", rows: 2, maxlength: 400, placeholder: this.l(S.padPlaceholder), value: this.said, data: { f: "say" },
          oninput: (event) => { this.said = event.target.value; },
          onkeydown: (event) => { if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); event.target.form.requestSubmit(); } },
        }),
        h("button", { class: "button", id: "hand-over" }, this.l(S.padSend))),
      this.model ? "" : h("p", { class: "small mode" }, this.l(S.modeWords), " ", h("a", { href: "#assistant" }, this.l(S.connect))),
      h("p", { class: "small" }, this.l(S.padPick)),
      h("div", { class: "chips" },
        pick(S.pickLeave, () => this.openForm("leave")),
        pick(S.pickLeft, () => this.askRequest(request("leave-left", { who: [] }, [S.pickLeft]))),
        pick(S.pickDuty, () => this.askRequest(request("duty", { post: "", date: "2027-04-24" }, [S.pickDuty, dayName("2027-04-24")]))),
        pick(S.pickTeach, () => this.openForm("teach"))),
      this.form === "leave" ? this.dayForm() : "",
      this.form === "teach" ? this.teachForm() : "",
      this.model ? h("fieldset", { class: "listener" }, h("legend", {}, this.l(S.modeChoice)), ["list", "model"].map((id) => h("label", {}, h("input", { type: "radio", name: "listener", value: id, checked: this.listener === id, data: { f: `listen-${id}` }, onchange: () => { this.listener = id; this.drawPad(); } }), id === "list" ? this.l(S.modeList) : `${this.l(S.modeModel)} (${this.model.name}, ${this.model.host})`))) : "",
      this.model && h("p", { class: "small mode" }, useModel ? this.l(S.modelEnglish).split(/(?<=\.)\s(?=아래)/)[0] : this.l(S.modeWords)));
  }

  openForm(name) {
    this.form = this.form === name ? "" : name;
    this.drawPad();
    $("#pad .card-form input, #pad .card-form textarea")?.focus();
  }

  dayForm() {
    return h("form", {
      class: "card-form",
      onsubmit: (event) => {
        event.preventDefault();
        const date = String(new FormData(event.target).get("date"));
        this.form = "";
        this.drawPad();
        this.askRequest({ intent: "leave", slots: { date }, heard: [t("time off", "쉬는 날"), dayName(date)] });
      },
    }, h("label", {}, this.l(S.pickDay), h("input", { type: "date", name: "date", required: true, min: "2027-04-24", max: "2027-12-31", value: "2027-04-26", data: { f: "day" } })), h("button", { class: "button" }, this.l(S.prepare)));
  }

  teachForm() {
    return h("form", {
      class: "card-form",
      onsubmit: (event) => {
        event.preventDefault();
        const said = new FormData(event.target);
        this.form = "";
        this.drawPad();
        this.askRequest({ intent: "teach", slots: { text: String(said.get("text")), topic: String(said.get("topic")) }, heard: [S.placeNote, NOTE_TOPICS[said.get("topic")]] });
      },
    }, h("label", {}, this.l(S.teachLabel), h("textarea", { name: "text", rows: 2, maxlength: 300, required: true, placeholder: this.l(S.teachPlaceholder), data: { f: "teach" } })),
    h("label", {}, this.l(S.teachTopic), h("select", { name: "topic", data: { f: "teach-topic" } }, Object.keys(NOTE_TOPICS).map((id) => h("option", { value: id }, this.l(NOTE_TOPICS[id]))))),
    h("button", { class: "button" }, this.l(S.teachSend)));
  }

  // ---------------------------------------------------------------- asking

  async askWords(words, how) {
    if (this.busy) { this.oneMoment(); return; }
    const said = String(words || "").trim();
    const { interpret } = await import("./interpreter.js");
    const request = interpret(said);
    if (said) this.desk.note({ by: "hand", act: "ask", how, words: said.slice(0, 160), intent: request.intent });
    if (said && this.model && this.listener === "model") {
      this.said = "";
      this.drawPad();
      await this.model.send(said);
      return;
    }
    if (said) this.said = "";
    await this.askRequest({ ...request, how }, false);
  }

  async askRequest(request, log = true) {
    if (this.busy) return;
    if (log) this.desk.note({ by: "hand", act: "ask", how: "picked", words: (request.heard || []).map((word) => say(word, "en")).join(", ") });
    if (request.intent === "go") { this.leave(); return; }
    const answer = colleague.work(request);
    answer.how = request.how || "picked";
    this.busy = this.l(S.looking);
    this.drawTrace([]);
    this.drawPad();
    if (answer.opened.length) await this.lookUp();
    for (let i = 0; i < answer.opened.length; i += 1) {
      this.busy = `${this.l(S.looking)} ${this.l(TOOLS[answer.opened[i].tool].name)}`;
      this.drawBusy();
      this.drawTrace(answer.opened.slice(0, i + 1));
      await wait(620);
    }
    this.busy = "";
    this.putAnswer(answer);
    this.drawAnswers();
    this.drawMemo();
    this.announce(this.l(answer.main));
    this.showAnswer();
  }

  /** A second request while the first is on its way: say so, and keep the words on the pad. */
  oneMoment() {
    const line = $("#answers .busy");
    if (line) line.textContent = `${this.busy} ${this.l(S.oneMoment)}`;
    this.announce(this.l(S.oneMoment));
  }

  /** Bring the scene into view, so the visitor sees which tools are opened, in place. */
  async lookUp() {
    if (calm()) return;
    const away = Math.abs($("#scene").getBoundingClientRect().top);
    if (away < 8) return;
    $("#scene").scrollIntoView({ behavior: "smooth", block: "start" });
    await wait(Math.min(650, 250 + away * 0.4));
  }

  showAnswer() {
    const top = $("#answers .answer");
    top?.querySelector(".main")?.focus({ preventScroll: true });
    const box = top?.getBoundingClientRect();
    if (!box) return;
    // Enough of the answer already shows under the scene: leave the scene in view.
    if (box.top >= 0 && box.top < innerHeight * 0.62) return;
    top.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
  }

  putAnswer(answer) {
    this.count += 1;
    this.answers.unshift({ ...answer, key: this.count });
    this.answers.length = Math.min(this.answers.length, MOST_ANSWERS);
    this.keepLast();
  }

  /** Remember the last look-up in this tab, so a reload does not lose what changed. */
  keepLast() {
    const last = this.answers.find((one) => ASK_AGAIN.includes(one.intent));
    try { if (last) sessionStorage.setItem(LAST_KEY, JSON.stringify({ request: last.request, before: last.before || "" })); } catch { /* The page works without it. */ }
  }

  bringBackLast() {
    try {
      const { request, before } = JSON.parse(sessionStorage.getItem(LAST_KEY) || "{}");
      if (!ASK_AGAIN.includes(request?.intent)) return;
      const made = colleague.work(request);
      this.putAnswer({ ...made, before });
    } catch { sessionStorage.removeItem?.(LAST_KEY); }
  }

  drawBusy() {
    const line = $("#answers .busy");
    if (line) line.textContent = this.busy;
    else $("#answers").prepend(h("p", { class: "paper busy hand" }, this.busy));
  }

  // ---------------------------------------------------------------- answers

  drawAnswers() {
    const [latest, ...rest] = this.answers;
    redraw($("#answers"),
      this.busy ? h("p", { class: "paper busy hand" }, this.busy) : "",
      latest ? this.answer(latest) : "",
      rest.length ? h("details", { class: "earlier", open: this.earlierOpen, ontoggle: (event) => { this.earlierOpen = event.target.open; } }, h("summary", {}, `${this.l(S.earlier)} (${rest.length})`), rest.map((answer) => this.answer(answer))) : "");
  }

  answer(answer) {
    const { request = {} } = answer;
    const draft = answer.draft ? this.desk.seals.look(answer.draft) : null;
    const errand = ERRANDS.find((one) => one.id === answer.errand);
    // A rule written after the answer replaces its line that said nobody had written one.
    const noRule = say(this.desk.rulingWords(null), "en");
    const ruled = draft?.status === "draft" && draft.ruling && draft.ruling.status !== "no-rule";
    const heard = (request.heard || []).map((word) => this.l(word)).join(" · ");
    return h("article", { class: "paper answer", data: { key: answer.key } },
      h("div", { class: "asked" },
        request.said ? h("p", {}, h("span", { class: "small" }, `${this.l(S.asked)} `), h("span", { class: "hand" }, `“${request.said}”`)) : "",
        heard ? h("p", { class: "small" }, `${this.l(request.said ? S.heard : S.picked)} ${heard}`) : ""),
      answer.before ? h("p", { class: "before" }, h("span", { class: "small" }, `${this.l(S.before)} `), h("s", {}, this.l(answer.before))) : "",
      h("p", { class: "main", tabindex: "-1" }, this.l(answer.main)),
      answer.before ? h("p", { class: "small reread" }, this.l(S.reread)) : "",
      (answer.lines || []).filter((line) => this.l(line) && !(ruled && say(line, "en") === noRule)).map((line) => h("p", { class: "line" }, this.l(line))),
      answer.byModel ? h("p", { class: "small" }, this.l(S.modelSaid)) : "",
      answer.picture ? this.picture(answer.picture) : "",
      !draft && answer.receipts?.length ? this.receipts(answer) : "",
      draft ? this.draftSlip(draft, answer) : answer.draft ? h("p", { class: "line" }, this.l(S.torn)) : "",
      draft && answer.receipts?.length ? this.receipts(answer) : "",
      answer.handTo ? h("p", { class: "hand-to" }, `${this.l(S.handTo)} `, h("b", {}, this.l(ROLES[answer.handTo]))) : "",
      errand?.id === "left" && !this.desk.state.done.left && !this.desk.paperOpened() ? h("p", { class: "line" }, this.l(S.paperFirst)) : "",
      this.offers(answer, draft, errand),
      answer.opened?.length ? h("p", { class: "small steps" }, `${this.l(S.opened)} `, answer.opened.map((stop, i) => [i ? " → " : "", h("span", { class: "step" }, h("span", { class: "step-no", "aria-hidden": "true" }, String(i + 1)), this.l(TOOLS[stop.tool].name))])) : "");
  }

  picture(id) {
    const post = this.desk.state.board.find((one) => one.id === id);
    return post && PHOTOS[post.art] ? h("figure", { class: "found-photo" }, picture(PHOTOS[post.art], "photo"), h("figcaption", { class: "hand" }, this.l(post.caption))) : "";
  }

  receipts(answer) {
    const list = answer.receipts.map((one, i) => {
      const checked = one.source === "notes" ? { status: "same" } : this.desk.recheck(one);
      return h("li", {}, h("button", {
        type: "button", class: `receipt ${checked.status}`, data: { f: `rc-${answer.key}-${i}` },
        onclick: () => (one.source === "notes" ? this.showTold(one.place) : one.source === "public" ? this.showPublic(one.place) : this.openTool(one.source, "", one.place, answer)),
      }, h("span", { class: "receipt-place" }, this.l(one.label)), h("span", { class: "receipt-value" }, `${this.l(S.itSays)}: `, h(checked.status === "same" ? "b" : "s", {}, this.valueWords(one)), checked.status === "changed" ? h("b", {}, ` ${this.l(S.now)}: ${this.valueWords({ ...one, value: checked.now })}`) : checked.status === "gone" ? h("b", {}, ` ${this.l(S.goneNow)}`) : ""), h("span", { class: "receipt-go" }, this.l(S.show))));
    });
    const shown = list.length > 4 ? 2 : list.length;
    return h("div", { class: "receipts" }, h("h3", {}, this.l(S.from)), h("ul", {}, list.slice(0, shown)),
      list.length > shown ? h("details", { class: "more", open: answer.allReceipts, ontoggle: (event) => { answer.allReceipts = event.target.open; } }, h("summary", {}, `${this.l(S.moreReceipts)} (${list.length - shown})`), h("ul", {}, list.slice(shown))) : "");
  }

  valueWords(one) {
    if (one.source === "ledger" && one.place[0] !== "B") return this.l(daysCount(one.value));
    if (one.source === "schedule" && one.place.startsWith("rule:")) return this.l(this.desk.ruleWords(one.value));
    if (one.source === "schedule") {
      if (!one.value) return this.l(S.empty);
      return one.value.startsWith("away:") ? `${this.l(STAFF[one.value.slice(5)].name)} (${this.l(S.away)})` : this.l(STAFF[one.value].name);
    }
    if (one.source === "public" && one.place !== "card") return this.l(one.value);
    const words = this.l(one.value);
    return `“${words.length > 90 ? `${words.slice(0, 88)}…` : words}”`;
  }

  /**
   * What can be done next. One step is the one to take now, and only that is a strong button:
   * the seal when a draft waits for it, the paper before anybody is told, else crossing off.
   * A list to choose from has no such step. What a receipt above already opens is left out.
   */
  offers(answer, draft, errand) {
    const row = (place) => String(place).replace(/^[A-E](?=\d)/, "");
    const seen = (offer) => offer.do === "open" && (answer.receipts || []).some((one) => one.source === offer.tool && offer.place && row(one.place) === row(offer.place));
    const list = (answer.offers || []).filter((offer) => !seen(offer));
    const finish = errand && !this.desk.state.done[errand.id] && (!draft || draft.status === "sealed");
    const paperFirst = errand?.id === "left" && !this.desk.paperOpened();
    const choices = list.length > 1 && list.every((offer) => ["request", "ask"].includes(offer.do));
    const waiting = draft?.status === "draft" && !["held", "disagree"].includes(draft.ruling?.status);
    const lead = waiting || choices ? -1 : finish && !paperFirst ? "finish" : list.length ? 0 : "finish";
    const kind = (i) => (i === lead ? "button strong" : choices ? "button" : "quiet");
    const made = list.map((offer, i) => {
      const data = { f: `of-${answer.key}-${i}` };
      const button = (label, act) => h("button", { type: "button", class: kind(i), data, onclick: act }, this.l(label));
      if (offer.do === "open") return button(offer.label, () => (offer.tool === "binder" ? this.openTool("binder", offer.place, "", answer) : this.openTool(offer.tool, "", offer.place, answer)));
      if (offer.do === "ask") return button(offer.text, () => this.askWords(this.l(offer.text), "picked"));
      if (offer.do === "request") return button(offer.label, () => this.askRequest(offer.request));
      if (offer.do === "pick-day") return button(answer.request?.slots?.date ? S.otherDay : S.pickDay, () => { this.form = ""; this.openForm("leave"); $("#pad").scrollIntoView({ block: "center" }); });
      if (offer.do === "teach") return button(S.pickTeach, () => { this.form = ""; this.openForm("teach"); });
      if (offer.do === "go") return button(S.go, () => this.leave());
      if (offer.do === "write-rule" && (!draft || draft.status === "draft")) return button(offer.label, () => { this.view.ruleDate = offer.date || "2027-04-26"; this.openTool("schedule", "", "rules", answer); });
      return "";
    }).filter(Boolean);
    if (finish) made[lead === "finish" ? "unshift" : "push"](h("button", { type: "button", class: `${kind("finish")} finish`, data: { f: `finish-${answer.key}` }, onclick: () => this.desk.crossOff(errand.id) }, this.l(FINISH[errand.id])));
    return made.length ? h("div", { class: "row offers" }, made) : "";
  }

  // ---------------------------------------------------------------- drafts and the seal

  /**
   * One paper waiting for a seal.
   *
   * :param onPass: For the seal dialog only: gets the press instead of sealing at once.
   */
  draftSlip(draft, answer = {}, onPass = null) {
    const sealed = draft.status === "sealed";
    const names = { leave: S.leaveSlip, "group-note": S.groupNote, "place-note": S.placeNote, stay: S.stayLetter };
    const stopped = !sealed && ["held", "disagree"].includes(draft.ruling?.status);
    const sealIt = (event) => {
      if (onPass) { onPass(event); return; }
      const result = this.desk.press(draft.id, draft.version, event);
      if (answer.key) answer.sealWords = result.message;
      this.announce(this.l(result.message));
      if (result.ok && answer.errand && !this.desk.state.done[answer.errand]) this.desk.crossOff(answer.errand);
      this.drawAnswers();
    };
    return h("section", { class: `slip-paper${sealed ? " is-sealed" : ""}`, "aria-label": this.l(names[draft.kind]) },
      h("div", { class: "slip-head" }, h("h3", {}, this.l(names[draft.kind])), sealed ? "" : h("span", { class: "draft-word" }, this.l(S.draft))),
      this.draftBody(draft, sealed || Boolean(onPass)),
      h("div", { class: "seal-row" },
        h("div", { class: "seal-box" }, sealed ? drawing(settings.lang === "ko" ? print("접수", "확인") : print("FRONT", "DESK"), "print-holder") : h("span", {}, this.l(S.sealHere))),
        sealed ? h("p", { class: "seal-words" }, this.l(answer.sealWords || this.desk.sealedWords(draft)))
          : stopped ? h("p", { class: "seal-words" }, this.l(answer.handTo ? S.cannotSeal : this.desk.rulingWords(draft.ruling)))
            : h("div", { class: "seal-acts" },
              answer.sealWords ? h("p", { class: "seal-words" }, this.l(answer.sealWords)) : "",
              h("button", { type: "button", class: "button seal", data: { f: `seal-${draft.id}` }, onclick: sealIt }, picture(SEAL, "stamp"), this.l(S.press)),
              onPass ? "" : h("button", { type: "button", class: "quiet", data: { f: `tear-${draft.id}` }, onclick: () => this.desk.discardDraft(draft.id) }, this.l(S.tear)))));
  }

  draftBody(draft, fixed) {
    const { payload } = draft;
    const pairs = (list) => h("dl", {}, list.map(([label, value]) => h("div", {}, h("dt", {}, this.l(label)), h("dd", { class: /^\d+$/.test(this.l(value)) ? "" : "hand" }, this.l(value)))));
    if (draft.kind === "leave") {
      return pairs([[S.who, t(`${STAFF[payload.who].name.en} (${STAFF[payload.who].role.en})`, `${STAFF[payload.who].name.ko} (${STAFF[payload.who].role.ko})`)], [S.day, dayName(payload.date)], [S.days, String(payload.days)]]);
    }
    if (draft.kind === "stay") {
      return pairs([[S.who, payload.name || "—"], [S.arrives, dayName(payload.arrive)], [S.nights, String(payload.nights)], [S.people, String(payload.people)], [S.via, payload.caller || "—"]]);
    }
    if (draft.kind === "place-note") {
      if (fixed) return h("p", { class: "hand big" }, `“${payload.text}”`);
      return h("label", {}, h("span", { class: "visually-hidden" }, this.l(S.edit)), h("textarea", { class: "hand", rows: 2, maxlength: 300, value: payload.text, data: { f: `pn-${draft.id}` }, onchange: (event) => { if (event.target.value.trim()) this.desk.reviseDraft(draft.id, { ...payload, text: event.target.value.trim() }); } }));
    }
    const lines = payload.lines.map((line) => this.l(line));
    if (fixed) return h("div", {}, h("p", { class: "hand big" }, this.l(dayName(payload.date))), h("ul", { class: "hand" }, lines.map((line) => h("li", {}, line))));
    return h("label", {}, h("span", { class: "hand big" }, this.l(dayName(payload.date))), h("textarea", {
      class: "hand", rows: Math.max(6, lines.length + 2), value: lines.join("\n"), data: { f: `gn-${draft.id}` }, "aria-label": this.l(S.groupNote),
      onchange: (event) => this.desk.reviseDraft(draft.id, { ...payload, lines: event.target.value.split("\n").map((line) => line.trim().slice(0, 300)).filter(Boolean).slice(0, 20) }),
    }));
  }

  /**
   * Hold one draft out in a dialog. Used when an agent asks for a seal.
   *
   * :return: A promise of the pass made from the visitor's press, or null.
   */
  holdOut(draft) {
    return new Promise((resolve) => {
      let pass = null;
      const dialog = h("dialog", { class: "seal-dialog paper", "aria-labelledby": "seal-ask" });
      const slip = this.draftSlip(draft, {}, (event) => {
        pass = this.desk.gate.witness(event, VISITOR);
        if (pass) dialog.close();
      });
      dialog.append(h("h2", { id: "seal-ask", tabindex: "-1", autofocus: true }, this.l(S.sealAsk)), slip, h("button", { type: "button", class: "button", onclick: () => dialog.close() }, this.l(S.sealNo)));
      dialog.addEventListener("close", () => { dialog.remove(); resolve(pass); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  // ---------------------------------------------------------------- what it has been told

  drawTold() {
    const { notes } = this.desk.state;
    redraw($("#told"),
      h("h2", { id: "told-title" }, this.l(S.told)),
      h("p", { class: "small" }, this.l(S.toldNote)),
      notes.length ? h("ul", { class: "told-list" }, notes.map((note) => h("li", { data: { place: `notes:${note.id}` } },
        this.editing === note.id
          ? h("form", { class: "inline-form", onsubmit: (event) => { event.preventDefault(); this.editing = ""; if (!this.desk.editNote(note.id, new FormData(event.target).get("text"))) this.drawTold(); } }, h("label", {}, this.l(S.edit), h("textarea", { name: "text", rows: 2, maxlength: 300, value: this.l(note.text), data: { f: `ne-${note.id}` } })), h("button", { class: "button" }, this.l(S.save)))
          : [h("p", { class: "hand" }, this.l(note.text)), h("p", { class: "small" }, `${this.l(ROLES[note.by])} · ${this.l(NOTE_TOPICS[note.topic])}`,
            h("button", { type: "button", class: "quiet", data: { f: `ed-${note.id}` }, onclick: () => { this.editing = note.id; this.drawTold(); $(`[data-f="ne-${note.id}"]`)?.focus(); } }, this.l(S.edit)),
            h("button", { type: "button", class: "quiet", data: { f: `rn-${note.id}` }, onclick: () => this.desk.removeNote(note.id) }, this.l(S.remove)))])))
        : h("p", {}, this.l(S.toldNone)));
  }

  showTold(id) {
    const line = $(`[data-place="notes:${CSS.escape(id)}"]`);
    if (!line) return;
    line.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" });
    this.circle(line);
  }

  /** What the centre tells everyone: the card and the calendar, at the line a receipt names. */
  showPublic(place) {
    const near = place === "card" ? FIRST_DAY : place;
    const nights = [-2, -1, 0, 1, 2, 3, 4].map((step) => addDays(near, step)).filter((date) => roomsOn(date) !== undefined);
    const dialog = h("dialog", { class: "paper public", "aria-labelledby": "public-title" },
      h("h2", { id: "public-title", tabindex: "-1", autofocus: true }, this.l(S.publicTitle)),
      h("p", { class: "small" }, this.l(S.publicNote)),
      place === "card"
        ? h("ul", {}, [...CENTRE.offers, CENTRE.notOffered, CENTRE.arrival].map((line) => h("li", {}, this.l(line))))
        : h("ul", {}, nights.map((date) => h("li", { "aria-current": date === place ? "true" : null }, h("span", {}, this.l(dayName(date))), h(date === place ? "mark" : "span", {}, this.l(this.desk.valueAt("public", date)))))),
      h("div", { class: "row" }, h("button", { type: "button", class: "button", onclick: () => dialog.close() }, this.l(S.back))));
    dialog.addEventListener("close", () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  // ---------------------------------------------------------------- an open tool

  /**
   * Open a tool where it stands.
   *
   * :param page: The person, day or notice to turn to.
   * :param place: The exact place a receipt points at, to circle.
   * :param answer: The answer being checked, shown at the top of the sheet.
   */
  openTool(tool, page = "", place = "", answer = null) {
    const same = this.view.tool === tool;
    let turn = page || (same ? this.view.page : "");
    if (place && tool === "guestbook") [turn] = place.split("/");
    if (place && tool === "board") turn = place;
    const ruleDate = place === "rules" ? this.view.ruleDate : undefined;
    this.view = { tool, page: turn, from: answer, place, ruleDate, back: same ? this.view.back : document.activeElement?.dataset?.f || document.activeElement?.id };
    this.desk.opened("hand", tool, place || turn);
    $("#memo").hidden = true;
    $("#sheet").hidden = false;
    document.body.classList.add("sheet-open");
    this.drawSheet();
    this.labelScene();
    const sheet = $("#sheet");
    if (place) this.pointAt(tool, place);
    else {
      sheet.scrollTop = 0;
      $("#sheet-title").focus({ preventScroll: true });
      if (window.innerWidth >= 900 && sheet.getBoundingClientRect().top > innerHeight * 0.75) sheet.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
    }
  }

  drawSheet() {
    const { tool, from } = this.view;
    if (!tool) return;
    $("#sheet").dataset.tool = tool;
    redraw($("#sheet"),
      h("div", { class: "sheet-head" },
        h("div", {}, h("h2", { id: "sheet-title", tabindex: "-1" }, this.l(TOOLS[tool].name)), h("p", { class: "small" }, this.l(TOOLS[tool].where))),
        h("button", { type: "button", class: "button", data: { f: "put-back" }, onclick: () => this.closeTool() }, this.l(S.back))),
      from ? h("p", { class: "checking" }, h("span", { class: "small" }, `${this.l(S.cameFrom)} `), from.before ? h("s", {}, this.l(from.before)) : "", from.before ? " " : "", h("b", {}, this.l(from.main))) : "",
      h("div", { class: `sheet-body is-${tool}` }, this.sheets.draw(tool)),
      h("button", { type: "button", class: "more-below", tabindex: -1, "aria-hidden": "true", onclick: () => $("#sheet").scrollBy({ top: innerHeight * 0.5, behavior: calm() ? "auto" : "smooth" }) }, h("span", {}, this.l(S.moreBelow))));
    this.hintMore();
    $("#sheet").style.setProperty("--head", `${$("#sheet .sheet-head").offsetHeight}px`);
    if (this.view.place) this.circle(this.placeElement(tool, this.view.place), false);
  }

  /** Say that the open tool goes on below, as long as it does. */
  hintMore() {
    const sheet = $("#sheet");
    sheet.classList.toggle("goes-on", sheet.scrollHeight - sheet.scrollTop - sheet.clientHeight > 40);
  }

  placeElement(tool, place) {
    return $("#sheet").querySelector(`[data-place="${CSS.escape(`${tool}:${place}`)}"]`);
  }

  pointAt(tool, place) {
    this.view.place = place;
    const element = this.placeElement(tool, place);
    if (!element) { $("#sheet-title")?.focus({ preventScroll: true }); return; }
    this.circle(element);
    element.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: innerWidth < 900 ? "center" : "nearest", inline: "nearest" });
    const target = element.querySelector("input, select, h3, button.post-title") || $("#sheet-title");
    target.focus({ preventScroll: true });
  }

  circle(element, once = true) {
    if (!element) return;
    const region = element.closest("#sheet, #told");
    region?.querySelectorAll(".circled").forEach((old) => old.classList.remove("circled", "just-now"));
    element.classList.add("circled");
    if (once) element.classList.add("just-now");
  }

  closeTool() {
    const { back } = this.view;
    this.view = { tool: "", page: "", from: null };
    $("#sheet").hidden = true;
    $("#memo").hidden = false;
    document.body.classList.remove("sheet-open");
    this.labelScene();
    const again = back && (document.getElementById(back) || $(`[data-f="${CSS.escape(back)}"]`));
    (again || $("#memo")).focus({ preventScroll: Boolean(again) });
  }

  // ---------------------------------------------------------------- out to the guest

  leave() {
    if (this.view.tool) this.closeTool();
    this.desk.note({ by: "hand", act: "go" });
    this.desk.save();
    $("#desk-view").hidden = true;
    $("#ending").hidden = false;
    this.drawEnding();
    scrollTo(0, 0);
    $("#ending h1").focus({ preventScroll: true });
  }

  drawEnding() {
    $("#ending").replaceChildren(
      h("div", { class: "porch" }, picture(porch(settings.lang))),
      h("div", { class: "end-words" },
        h("div", { class: "end-hello" }, h("h1", { tabindex: "-1" }, this.l(S.endTitle)), h("p", { class: "end-intro" }, this.l(S.endIntro))),
        this.dayNote(),
        h("div", { class: "closing" },
          h("div", {},
            h("p", { class: "name-it" }, this.l(S.endName)),
            h("div", { class: "row" },
              h("a", { class: "button strong", href: "why.html" }, this.l(S.why)),
              h("button", { type: "button", class: "button", onclick: () => this.comeBack() }, this.l(S.endBack)))),
          h("div", {},
            h("p", { class: "ideas" }, endingLines(this.desk.state).map((line) => `${this.l(line.place)} `)),
            h("p", { class: "measured" }, this.l(S.endMeasured))))));
  }

  /** One slip with what this visitor did this morning, in the order of the four things. */
  dayNote() {
    const { groups } = whatWasDone(this.desk.state);
    const mark = () => drawing(settings.lang === "ko" ? print("접수", "확인") : print("FRONT", "DESK"), "print-holder");
    const part = ({ name, lines, seals }) => h("div", {}, h("dt", {}, this.l(name)), h("dd", { class: "hand" }, lines.map((line) => h("p", { class: seals ? "sealed-line" : "" }, seals ? mark() : "", this.l(line)))));
    return h("section", { class: "day-note", "aria-labelledby": "day-note" },
      h("header", {}, h("h2", { id: "day-note", class: "hand" }, this.l(S.endNote)), h("p", { class: "small" }, this.l(dayName(TODAY)))),
      h("div", { class: "day-parts" }, h("dl", {}, part(groups[0])), h("dl", {}, groups.slice(1).map(part))));
  }

  comeBack() {
    $("#ending").hidden = true;
    $("#desk-view").hidden = false;
    scrollTo(0, 0);
    this.drawTrace();
    $("#memo").focus({ preventScroll: true });
  }

  askOver() {
    const dialog = h("dialog", { class: "paper", "aria-labelledby": "over-ask" }, h("h2", { id: "over-ask", tabindex: "-1", autofocus: true }, this.l(S.over)), h("p", {}, this.l(S.overSure)),
      h("div", { class: "row" }, h("button", { type: "button", class: "button strong", onclick: () => this.desk.reset() }, this.l(S.yesOver)), h("button", { type: "button", class: "button", onclick: () => dialog.close() }, this.l(S.noOver))));
    dialog.addEventListener("close", () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  // ---------------------------------------------------------------- with a model, from site.js

  modelStarts(said) {
    this.model.running = true;
    this.busy = this.l(S.modelWait);
    this.drawTrace([]);
    this.drawAnswers();
    this.modelSaid = said;
  }

  modelEnds({ text, receipts, drafts, error }) {
    this.model.running = false;
    this.busy = "";
    const draft = [...drafts].reverse().find((id) => this.desk.seals.look(id)) || "";
    this.putAnswer({
      intent: "model",
      request: { said: this.modelSaid },
      main: error ? `${this.l(S.modelFail)} ${error}` : text,
      byModel: !error,
      lines: [], receipts, offers: [], draft, opened: this.stops || [],
      errand: error ? "" : errandFor(receipts, draft ? this.desk.seals.look(draft) : null),
    });
    this.drawAnswers();
    this.drawMemo();
    this.announce(error || text);
    this.showAnswer();
  }
}

export const App = new DeskApp();
App.start();
export { h, S, TODAY, storage };
