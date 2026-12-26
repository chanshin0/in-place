// The front desk: the five old tools, the colleague's readings of them, drafts and seals.
//
// Three groups of methods, kept apart on purpose:
//   read*, find*      what the colleague may look at. Each returns receipts.
//   draft*            what the colleague may prepare. A draft changes no tool.
//   byHand, press...  what only the page's own controls call, with a person's event.
// site-actions.js wraps the first two groups and asks for the third. It has no way to do it.
import { PersonGate, RuleBook, SealDesk, receipt, recheck } from "../shared/in-place/in-place.js";
import { t, say, josa, isDate, dayName, addDays, weekdayOf, weekdayName, daysCount } from "./words.js";
import { TODAY, WEEK, VISITOR, STAFF, ROLES, TOOLS, POSTS, DAY_TAGS, TAG_NAMES, NOTE_TOPICS, morning } from "./world.js";
import { CENTRE, checkStay, roomsOn } from "./public-facts.js";
import { conceptsIn } from "./interpreter.js";

const COLUMNS = { A: "who", B: "role", C: "given", D: "used", E: "left" };
const COLUMN_NAMES = {
  B: t("work", "맡은 일"),
  C: t("days given", "준 날수"),
  D: t("days used", "쓴 날수"),
  E: t("days left", "남은 날수"),
};
const MAX_TEXT = 300;
const KEEP_KEY = "in-place:morning";
/** Letters from other sites' agents land here. bridge/stay-window.js writes it. */
export const LETTER_KEY = "in-place:letters";

const clean = (value, max = MAX_TEXT) => String(value ?? "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").trim().slice(0, max);
const copy = (value) => JSON.parse(JSON.stringify(value));

export class Desk {
  /**
   * :param options: storage, such as localStorage, or null to keep nothing; isPerson, for
   *   tests that stand in for a person's press.
   */
  constructor({ storage = null, isPerson } = {}) {
    this.storage = storage;
    this.gate = new PersonGate(isPerson ? { isPerson } : {});
    this.listeners = new Set();
    this.start(this.load() || morning());
  }

  start(state) {
    this.state = state;
    this.rules = new RuleBook({ gate: this.gate, rules: state.rules });
    this.seals = new SealDesk({
      gate: this.gate,
      drafts: state.drafts,
      ruling: (draft) => (draft.kind === "leave" ? this.rulingFor(draft.payload.who, draft.payload.date) : null),
      writers: {
        leave: (payload) => this.#writeLeave(payload),
        "group-note": (payload, by) => this.#writeGroupNote(payload, by),
        "place-note": (payload, by) => this.#writePlaceNote(payload, by),
        stay: (payload, by) => this.#writeStay(payload, by),
      },
    });
  }

  load() {
    try {
      const saved = JSON.parse(this.storage?.getItem(KEEP_KEY) || "null");
      const fresh = morning();
      if (!saved || saved.v !== fresh.v) return null;
      for (const key of Object.keys(fresh)) {
        if (typeof saved[key] !== typeof fresh[key] || Array.isArray(saved[key]) !== Array.isArray(fresh[key])) return null;
      }
      return saved;
    } catch {
      return null;
    }
  }

  save() {
    this.state.rules = this.rules.list();
    this.state.drafts = this.seals.list().map(({ ruling, ...draft }) => (draft.status === "sealed" ? { ...draft, ruling } : draft));
    try { this.storage?.setItem(KEEP_KEY, JSON.stringify(this.state)); } catch { /* A full or closed store: the morning still works until the page closes. */ }
  }

  /** Put the morning back as it was. */
  reset() {
    this.start(morning());
    this.save();
    this.tell({ type: "reset" });
  }

  on(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  tell(event) {
    for (const listener of this.listeners) listener(event);
  }

  note(entry) {
    this.state.log.push(entry);
    if (this.state.log.length > 300) this.state.log.splice(0, this.state.log.length - 300);
  }

  /** Record that a tool was opened, and tell the page so it can show it in place. */
  opened(by, tool, place = "") {
    this.note({ by, act: "open", tool, place });
    this.save();
    this.tell({ type: "open", by, tool, place });
  }

  /** Whether the visitor has looked at the paper slips, or already changed the ledger. */
  paperOpened() {
    return this.state.log.some((one) => one.by === "hand" && (one.tool === "binder" || (one.tool === "ledger" && one.act === "edit")));
  }

  changed(tool, place, detail) {
    this.note({ by: "hand", act: "edit", tool, place, ...detail });
    this.save();
    this.tell({ type: "change", tool, place });
  }

  // ---------------------------------------------------------------- places

  row(who) {
    return this.state.ledger.findIndex((line) => line.who === who) + 2;
  }

  /** Read one place now. The binder is paper: only a person reads it, so it has no value here. */
  valueAt(source, place) {
    if (source === "ledger") {
      const [, column, number] = /^([A-E])(\d+)$/.exec(place) || [];
      const line = this.state.ledger[Number(number) - 2];
      if (!line) return undefined;
      if (column === "E") return line.given - line.used;
      if (column === "B") return STAFF[line.who].role;
      return line[COLUMNS[column]];
    }
    if (source === "schedule") {
      if (place.startsWith("rule:")) return this.rules.list().find((rule) => rule.id === place.slice(5));
      const [date, post] = place.split("/");
      return this.state.schedule[date]?.[post];
    }
    if (source === "board") return this.state.board.find((post) => post.id === place)?.caption;
    if (source === "guestbook") {
      const [date, id] = place.split("/");
      return this.state.guestbook[date]?.find((line) => line.id === id)?.text;
    }
    if (source === "notes") return this.state.notes.find((note) => note.id === place)?.text;
    if (source === "public" && place === "card") return CENTRE.offers[0];
    if (source === "public") {
      const rooms = roomsOn(place);
      return rooms === undefined ? undefined : t(rooms ? `${rooms} ${rooms === 1 ? "room" : "rooms"} open` : "no room", rooms ? `빈방 ${rooms}개` : "빈방 없음");
    }
    return undefined;
  }

  recheck(old) {
    return recheck(old, (source, place) => this.valueAt(source, place));
  }

  receiptFor(source, place) {
    return receipt({ source, place, value: this.valueAt(source, place), label: this.placeName(source, place) });
  }

  /** Words for a place, such as "Leave ledger, row 4, days left (E4)". */
  placeName(source, place) {
    if (source === "public") return place === "card" ? t("The centre’s public card, what it offers", "누구에게나 보여 주는 안내, 해 드리는 것") : t(`Published calendar, night of ${dayName(place).en}`, `안내 달력 ${dayName(place).ko} 밤`);
    const tool = source === "notes" ? t("What people here told me", "이곳 분들이 알려 준 것") : TOOLS[source].name;
    let where = t("", "");
    if (source === "ledger") {
      const [, column, number] = /^([A-E])(\d+)$/.exec(place);
      where = t(`row ${number}, ${COLUMN_NAMES[column].en} (${place})`, `${number}행 ${COLUMN_NAMES[column].ko} (${place})`);
    } else if (source === "schedule" && place.startsWith("rule:")) {
      where = t("rules, under the week", "주간표 아래 규칙");
    } else if (source === "schedule") {
      const [date, post] = place.split("/");
      where = t(`${dayName(date).en}, ${POSTS[post].en}`, `${dayName(date).ko}, ${POSTS[post].ko}`);
    } else if (source === "board") {
      const post = this.state.board.find((item) => item.id === place);
      where = t(`no. ${place.slice(1)}, ${post.date.slice(0, 4)}`, `${place.slice(1)}번, ${post.date.slice(0, 4)}년`);
    } else if (source === "guestbook") {
      const [date, id] = place.split("/");
      const line = this.state.guestbook[date].findIndex((item) => item.id === id) + 1;
      where = t(`${dayName(date).en}, line ${line}`, `${dayName(date).ko}, ${line}째 줄`);
    } else if (source === "notes") {
      const note = this.state.notes.find((item) => item.id === place);
      where = t(`from ${ROLES[note.by].en}`, `${ROLES[note.by].ko}`);
    }
    return t(`${tool.en}, ${where.en}`, `${tool.ko} ${where.ko}`);
  }

  /** One receipt for each night a stay was checked against. */
  calendarReceipts(stay) {
    return stay.nights.map((night) => this.receiptFor("public", night.date));
  }

  // ---------------------------------------------------------------- the colleague reads

  /** Read one person's leave from the ledger. The ledger only: it cannot read the paper binder. */
  readLedger(who) {
    if (!Object.hasOwn(STAFF, who)) return { ok: false, reason: t("There is no such row in the ledger.", "장부에 그런 이름의 줄이 없습니다.") };
    const row = this.row(who);
    this.opened("colleague", "ledger", `E${row}`);
    const line = this.state.ledger[row - 2];
    return {
      ok: true,
      who,
      given: line.given,
      used: line.used,
      left: line.given - line.used,
      cannotRead: t("The paper binder. A person has to look.", "종이 연차철은 읽지 못합니다. 사람이 펴 보셔야 합니다."),
      receipts: [this.receiptFor("ledger", `E${row}`)],
      also: [this.receiptFor("ledger", `C${row}`), this.receiptFor("ledger", `D${row}`)],
    };
  }

  /** Read who is written down for one post on one day. */
  readDuty(date, post) {
    if (!isDate(date) || !this.state.schedule[date]) {
      return { ok: false, reason: t(`The schedule on the wall shows ${dayName(WEEK[0]).en} to ${dayName(WEEK[WEEK.length - 1]).en} only.`, `벽의 근무표에는 ${dayName(WEEK[0]).ko}부터 ${dayName(WEEK[WEEK.length - 1]).ko}까지만 있습니다.`) };
    }
    if (!Object.hasOwn(POSTS, post)) return { ok: false, reason: t("There is no such post on the schedule.", "근무표에 그런 자리가 없습니다.") };
    this.opened("colleague", "schedule", `${date}/${post}`);
    const value = this.state.schedule[date][post];
    const away = value.startsWith("away:");
    const who = away ? value.slice(5) : value;
    return { ok: true, date, post, who: away ? "" : who, away: away ? who : "", receipts: [this.receiptFor("schedule", `${date}/${post}`)] };
  }

  /** The posts a person holds on a day. */
  postsOf(who, date) {
    const day = this.state.schedule[date] || {};
    return Object.keys(day).filter((post) => day[post] === who);
  }

  /** Look for a notice by the scene someone describes, in the words people wrote under it. */
  findNotice(words) {
    const wanted = conceptsIn(clean(words));
    this.opened("colleague", "board");
    const found = [];
    for (const post of this.state.board) {
      const written = conceptsIn([post.title, post.body, post.caption].flatMap((part) => [say(part, "en"), say(part, "ko")]).join(" "));
      const matched = [...wanted].filter((word) => written.has(word));
      if (matched.length) found.push({ id: post.id, title: post.title, caption: post.caption, date: post.date, matched: matched.length });
    }
    found.sort((a, b) => b.matched - a.matched);
    const best = found.filter((post) => post.matched === found[0].matched && post.matched >= Math.min(2, wanted.size)).slice(0, 3);
    for (const post of best) this.opened("colleague", "board", post.id);
    return { ok: true, asked: wanted.size, found: best, receipts: best.map((post) => this.receiptFor("board", post.id)) };
  }

  /** Read one day of the guest notebook. */
  readGuestPage(date) {
    if (!isDate(date) || !this.state.guestbook[date]) return { ok: false, reason: t("The notebook has no page for that day yet.", "공책에 아직 그날 쪽이 없습니다.") };
    this.opened("colleague", "guestbook", date);
    const lines = this.state.guestbook[date].filter((line) => line.kind !== "note");
    return { ok: true, date, lines: copy(lines), receipts: lines.map((line) => this.receiptFor("guestbook", `${date}/${line.id}`)) };
  }

  rulingFor(who, date) {
    return this.rules.decide({ who, date, tags: DAY_TAGS[date] || [] });
  }

  /** Apply the rules people wrote to one person on one day. */
  readRules(who, date) {
    if (!isDate(date) || !Object.hasOwn(STAFF, who)) return { ok: false, reason: t("I need a person and a day.", "누구의 어느 날인지 알아야 합니다.") };
    this.opened("colleague", "schedule", "rules");
    const ruling = this.rulingFor(who, date);
    return { ok: true, who, date, ...ruling, receipts: ruling.rules.map((rule) => this.receiptFor("schedule", `rule:${rule.id}`)) };
  }

  /** Look through what people here told the colleague. */
  findNotes({ words = "", topics = [] } = {}) {
    const wanted = conceptsIn(clean(words));
    const found = this.state.notes.filter((note) => {
      if (topics.includes(note.topic)) return true;
      const written = conceptsIn(`${say(note.text, "en")} ${say(note.text, "ko")}`);
      const hits = [...wanted].filter((word) => written.has(word)).length;
      return hits >= Math.min(2, Math.max(1, wanted.size));
    });
    return { ok: true, notes: copy(found), receipts: found.map((note) => this.receiptFor("notes", note.id)) };
  }

  // ---------------------------------------------------------------- the colleague prepares

  newDraft(input) {
    const draft = this.seals.draft(input);
    this.note({ by: input.from === "letter" ? "letter" : "colleague", act: "draft", kind: input.kind, id: draft.id });
    this.save();
    this.tell({ type: "draft", id: draft.id });
    return draft;
  }

  /** Prepare a leave slip for the person at the desk. Nobody can ask for somebody else. */
  draftLeave(date, from = "colleague") {
    if (!isDate(date)) return { ok: false, field: "date", reason: t("Which day? I need a date.", "어느 날인지 알아야 합니다.") };
    if (date <= TODAY) return { ok: false, field: "date", reason: t(`${dayName(date).en} is not ahead of us. Leave is for a day to come.`, `${josa(dayName(date).ko, "은/는")} 이미 지났거나 오늘입니다. 앞으로 올 날을 골라 주세요.`) };
    if (this.state.binder.some((slip) => slip.who === VISITOR && !slip.struck && date >= slip.from && date < addDays(slip.from, slip.days))) {
      return { ok: false, field: "date", reason: t("There is already a slip for that day in the binder.", "그날 쪽지가 이미 연차철에 있습니다.") };
    }
    const open = this.seals.list().find((draft) => draft.kind === "leave" && draft.status === "draft" && draft.payload.date === date);
    if (open) return { ok: true, draft: open };
    const row = this.row(VISITOR);
    const receipts = [this.receiptFor("ledger", `E${row}`)];
    for (const post of this.postsOf(VISITOR, date)) receipts.push(this.receiptFor("schedule", `${date}/${post}`));
    return { ok: true, draft: this.newDraft({ kind: "leave", payload: { who: VISITOR, date, days: 1 }, receipts, from }) };
  }

  /** Gather what the tools say about a group into one note for everyone who works here. */
  draftGroupNote(date, from = "colleague") {
    const page = this.readGuestPage(date);
    if (!page.ok) return page;
    if (!page.lines.some((line) => line.kind === "arrival")) {
      return { ok: false, field: "date", reason: t(`The notebook has no group arriving on ${dayName(date).en}.`, `공책에는 ${dayName(date).ko}에 오시는 단체가 없습니다.`) };
    }
    const next = addDays(date, 1);
    const lines = page.lines.map((line, i) => ({ text: line.text, receipt: page.receipts[i] }));
    const after = this.readGuestPage(next);
    if (after.ok) after.lines.forEach((line, i) => lines.push({ text: t(`${dayName(next).en}: ${say(line.text, "en")}`, `${dayName(next).ko}: ${say(line.text, "ko")}`), receipt: after.receipts[i] }));
    const walk = this.readDuty(next, "walk");
    if (walk.ok && walk.who) lines.push({ text: t(`${STAFF[walk.who].name.en} leads that walk.`, `그 숲길은 ${josa(STAFF[walk.who].name.ko, "이/가")} 안내합니다.`), receipt: walk.receipts[0] });
    const told = this.findNotes({ topics: ["paths", "meals", "rooms", "guests"] });
    told.notes.forEach((note, i) => lines.push({ text: note.text, receipt: told.receipts[i], told: note.by }));
    const draft = this.newDraft({
      kind: "group-note",
      payload: { date, lines: lines.map(({ text }) => text), told: lines.filter((line) => line.told).length },
      receipts: lines.map((line) => line.receipt),
      from,
    });
    return { ok: true, draft };
  }

  /** Prepare a note about this place, in the words of the person who told it. */
  draftPlaceNote(words, topic, from = "colleague") {
    const said = clean(words);
    if (said.length < 4) return { ok: false, field: "text", reason: t("Tell me a little more, so I keep the right thing.", "무엇을 적어 둘지 조금만 더 말씀해 주세요.") };
    const kept = Object.hasOwn(NOTE_TOPICS, topic) ? topic : "other";
    return { ok: true, draft: this.newDraft({ kind: "place-note", payload: { text: said, topic: kept }, from }) };
  }

  /** A stay request from another site. It arrives as a draft like any other. */
  draftStay(letter) {
    const stay = checkStay(letter || {});
    if (!stay.ok) return stay;
    return {
      ok: true,
      draft: this.newDraft({
        kind: "stay",
        payload: {
          arrive: letter.arrive,
          nights: letter.nights,
          people: letter.people,
          name: clean(letter.name, 40),
          caller: clean(letter.caller, 100),
          reference: clean(letter.reference, 20),
        },
        from: "letter",
      }),
    };
  }

  /** Bring in letters that another site's agent left through the bridge window. */
  collectLetters() {
    let waiting = [];
    try { waiting = JSON.parse(this.storage?.getItem(LETTER_KEY) || "[]"); } catch { /* unreadable: nothing to collect */ }
    if (!Array.isArray(waiting)) waiting = [];
    let came = 0;
    for (const letter of waiting.slice(0, 5)) {
      const reference = clean(letter?.reference, 20);
      if (!reference || this.state.letters.includes(reference)) continue;
      if (this.draftStay(letter).ok) came += 1;
      this.state.letters.push(reference);
    }
    if (waiting.length) {
      try { this.storage?.removeItem(LETTER_KEY); } catch { /* the reference list above still stops doubles */ }
      this.save();
    }
    return came;
  }

  reviseDraft(id, payload) {
    const draft = this.seals.revise(id, payload);
    if (draft) { this.save(); this.tell({ type: "draft", id }); }
    return draft;
  }

  discardDraft(id) {
    const gone = this.seals.discard(id);
    if (gone) { this.note({ by: "hand", act: "discard", id }); this.save(); this.tell({ type: "draft", id }); }
    return gone;
  }

  // ---------------------------------------------------------------- a person presses

  /**
   * Press the seal on a draft.
   *
   * :param event: The click or key event itself. A script's event is refused.
   */
  press(id, version, event) {
    return this.pressWith(id, version, this.gate.witness(event, VISITOR));
  }

  /** The same, with a pass already made from a person's event in the seal dialog. */
  pressWith(id, version, pass) {
    const result = this.seals.press(id, version, pass);
    const draft = this.seals.look(id);
    if (result.ok) {
      this.note({ by: "hand", act: "seal", kind: draft.kind, id, date: draft.payload.date || "" });
      this.save();
      this.tell({ type: "sealed", id, kind: draft.kind });
    }
    return { ...result, message: result.ok ? this.sealedWords(draft) : this.refusedWords(result) };
  }

  refusedWords(result) {
    if (result.reason === "no-person") return t("Nothing was sealed. Only a person’s own press counts here.", "도장이 찍히지 않았습니다. 사람이 직접 눌러야 합니다.");
    if (result.reason === "changed") return t("The draft changed after you looked at it. Please look once more.", "보신 뒤에 초안이 바뀌었습니다. 한 번 더 봐 주세요.");
    if (result.reason === "already-sealed") return t("This one is already sealed.", "이미 도장을 찍은 것입니다.");
    if (result.reason === "held") return this.rulingWords(result.ruling);
    if (result.reason === "disagree") return this.rulingWords(result.ruling);
    if (result.reason === "unknown-draft") return t("I cannot find that draft.", "그 초안을 찾을 수 없습니다.");
    return t("It could not be written down. Nothing was sealed.", "적지 못했습니다. 도장이 찍히지 않았습니다.");
  }

  sealedWords(draft) {
    if (draft.kind === "leave") return t("Sealed. The slip is in the binder, the ledger counts one more day used, and the wall schedule says you are away.", "도장을 찍었습니다. 연차철에 쪽지를 넣고, 장부에 쓴 날을 하루 더하고, 벽 근무표에 쉬는 날로 적었습니다.");
    if (draft.kind === "group-note") return t("Sealed. The note is in the guest notebook.", "도장을 찍었습니다. 쪽지를 손님 공책에 붙였습니다.");
    if (draft.kind === "place-note") return t("Kept. I will use it from now on.", "적어 두었습니다. 이제부터 이걸 보고 일하겠습니다.");
    return t("Sealed. The stay is in the guest notebook.", "도장을 찍었습니다. 손님 공책에 적었습니다.");
  }

  /** Say what the rules say, and whose they are. */
  rulingWords(ruling) {
    const whose = (rule) => ROLES[rule.by] || t(rule.by, rule.by);
    if (!ruling || ruling.status === "no-rule") {
      return t("Nobody has written a rule about this day. I will not make one up.", "이날에 대해 사람이 써 둔 규칙은 없습니다. 제가 지어내지는 않겠습니다.");
    }
    if (ruling.status === "allowed") {
      const by = whose(ruling.rules[0]);
      return t(`${by.en} wrote that this day is fine.`, `${josa(by.ko, "이/가")} 이날은 괜찮다고 써 두었습니다.`);
    }
    if (ruling.status === "disagree") {
      const hold = whose(ruling.rules.find((rule) => rule.verdict === "hold"));
      const allow = whose(ruling.rules.find((rule) => rule.verdict === "allow"));
      return t(`Two rules disagree. ${hold.en} says stay, ${allow.en} says fine. I will not choose between people. One of the rules has to change first.`, `두 규칙이 서로 다릅니다. ${hold.ko}: 자리를 지킨다. ${allow.ko}: 쉬어도 된다. 제가 사람들 사이에서 고르지는 않겠습니다. 두 분이 먼저 정해 주세요.`);
    }
    const rule = ruling.rules[0];
    const by = whose(rule);
    return t(`The rule, by ${by.en}: “${this.ruleWords(rule).en}” I only apply it. The ${by.en} can change it.`, `${josa(by.ko, "이/가")} 쓴 규칙: “${this.ruleWords(rule).ko}” 저는 그대로 따를 뿐이고, 바꾸실 수 있는 분은 ${by.ko}입니다.`);
  }

  /** One rule as a sentence. */
  ruleWords(rule) {
    const who = rule.who === "everyone" ? t("Everyone", "모두") : STAFF[rule.who].role;
    let when;
    if (rule.when.date) when = t(`on ${dayName(rule.when.date).en}`, `${dayName(rule.when.date).ko}에`);
    else if (rule.when.weekday !== undefined) when = t(`every ${weekdayName(rule.when.weekday).en}`, `${weekdayName(rule.when.weekday).ko}마다`);
    else when = t(`on days ${TAG_NAMES[rule.when.tag].en}`, `${TAG_NAMES[rule.when.tag].ko}에`);
    const end = rule.verdict === "hold" ? t("stays in", "자리를 지킨다") : t("may be away", "쉬어도 된다");
    return t(`${who.en} ${end.en} ${when.en}.`, `${when.ko} ${josa(who.ko, "은/는")} ${end.ko}.`);
  }

  // Writers. SealDesk holds these and calls one only after a person's press.

  #writeLeave({ who, date, days }) {
    const slip = { id: this.freshId("s", this.state.binder), who, from: date, days };
    this.state.binder.push(slip);
    this.state.ledger[this.row(who) - 2].used += days;
    for (const post of this.postsOf(who, date)) this.state.schedule[date][post] = `away:${who}`;
    return slip;
  }

  #writeGroupNote({ date, lines }, by) {
    const line = { id: this.freshId("g", Object.values(this.state.guestbook).flat()), kind: "note", by, lines };
    line.text = t(lines.map((part) => say(part, "en")).join(" / "), lines.map((part) => say(part, "ko")).join(" / "));
    this.state.guestbook[date].push(line);
    return line;
  }

  #writePlaceNote({ text, topic }, by) {
    const note = { id: this.freshId("k", this.state.notes), by, topic, text };
    this.state.notes.push(note);
    return note;
  }

  #writeStay({ arrive, nights, people, name, reference }) {
    const page = (this.state.guestbook[arrive] ||= []);
    const line = {
      id: this.freshId("g", Object.values(this.state.guestbook).flat()),
      kind: "stay",
      text: t(`${name || "A guest"}, ${people} ${people === 1 ? "person" : "people"}, ${nights} ${nights === 1 ? "night" : "nights"}. Came by letter ${reference}.`, `${name || "손님"}, ${people}명, ${nights}박. 편지 ${josa(reference, "으로/로")} 부탁하심.`),
    };
    page.push(line);
    return line;
  }

  freshId(letter, list) {
    const highest = Math.max(0, ...list.map((item) => Number(String(item.id).slice(1)) || 0));
    return `${letter}${highest + 1}`;
  }

  // ---------------------------------------------------------------- by hand

  setLedger(who, column, value) {
    const field = COLUMNS[column];
    const number = Number(value);
    if (!["given", "used"].includes(field) || !Number.isInteger(number) || number < 0 || number > 60) return false;
    const line = this.state.ledger[this.row(who) - 2];
    const was = line[field];
    if (was === number) return true;
    line[field] = number;
    this.changed("ledger", `${column}${this.row(who)}`, { was, now: number, who });
    return true;
  }

  addSlip(date) {
    if (!isDate(date)) return false;
    const slip = { id: this.freshId("s", this.state.binder), who: VISITOR, from: date, days: 1 };
    this.state.binder.push(slip);
    this.changed("binder", slip.id, { date });
    return true;
  }

  strikeSlip(id) {
    const slip = this.state.binder.find((item) => item.id === id);
    if (!slip) return false;
    slip.struck = !slip.struck;
    this.changed("binder", id, { struck: slip.struck });
    return true;
  }

  setDuty(date, post, value) {
    const who = value.startsWith("away:") ? value.slice(5) : value;
    if (!this.state.schedule[date] || !Object.hasOwn(POSTS, post) || (who && !Object.hasOwn(STAFF, who))) return false;
    this.state.schedule[date][post] = value;
    this.changed("schedule", `${date}/${post}`, { date, now: value });
    return true;
  }

  setCaption(id, words) {
    const post = this.state.board.find((item) => item.id === id);
    if (!post) return false;
    post.caption = clean(words);
    this.changed("board", id, {});
    return true;
  }

  addGuestLine(date, words) {
    const said = clean(words);
    if (!said || !this.state.guestbook[date]) return false;
    const line = { id: this.freshId("g", Object.values(this.state.guestbook).flat()), text: said };
    this.state.guestbook[date].push(line);
    this.changed("guestbook", `${date}/${line.id}`, { date });
    return true;
  }

  removeGuestLine(date, id) {
    const page = this.state.guestbook[date];
    const at = page?.findIndex((line) => line.id === id) ?? -1;
    if (at < 0) return false;
    page.splice(at, 1);
    this.changed("guestbook", `${date}/${id}`, { date, removed: true });
    return true;
  }

  /** Write a rule on the wall. The role at the desk becomes its writer. */
  writeRule(rule, event) {
    const reason = rule.reason ? clean(rule.reason, 120) : "";
    const result = this.rules.write({ ...rule, ...(reason ? { reason } : {}) }, this.gate.witness(event, VISITOR));
    if (result.ok) {
      this.changed("schedule", `rule:${result.rule.id}`, { rule: this.ruleWords(result.rule) });
    }
    return result;
  }

  /** Take down your own rule. Another role's rule is theirs to change. */
  removeRule(id, event) {
    const rule = this.rules.list().find((item) => item.id === id);
    if (!rule) return { ok: false, reason: "unknown-rule" };
    if (rule.by !== VISITOR) return { ok: false, reason: "not-yours" };
    const result = this.rules.remove(id, this.gate.witness(event, VISITOR));
    if (result.ok) this.changed("schedule", "rules", { removed: true });
    return result;
  }

  editNote(id, words) {
    const note = this.state.notes.find((item) => item.id === id);
    const said = clean(words);
    if (!note || !said) return false;
    note.text = said;
    this.changed("notes", id, {});
    return true;
  }

  removeNote(id) {
    const at = this.state.notes.findIndex((item) => item.id === id);
    if (at < 0) return false;
    this.state.notes.splice(at, 1);
    this.changed("notes", id, { removed: true });
    return true;
  }

  crossOff(errand, on = true) {
    if (on) this.state.done[errand] = true;
    else delete this.state.done[errand];
    this.save();
    this.tell({ type: "errand", errand });
  }

  leaveWords() {
    const left = this.valueAt("ledger", `E${this.row(VISITOR)}`);
    return daysCount(left);
  }
}
