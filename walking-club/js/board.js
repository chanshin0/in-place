// The noticeboard: the sign-up sheet, the club's rules, what the centre answered, and the
// notice to members. Receipts, rules and the seal come from the shared module; this file
// only says what they mean for a walking club.
import { PersonGate, RuleBook, SealDesk, receipt, recheck } from "../../shared/in-place/in-place.js";
import { t, isDate, dayName } from "../../js/words.js";
import { DAYS, NIGHTS } from "./public.js";

const KEEP_KEY = "slow-walkers:board";
const ORGANISER = "Dami";
const MOST_LINES = 12;

export const ROLES = {
  organiser: t("Dami, organiser", "다미, 총무"),
  secretary: t("The secretary", "서기"),
  meeting: t("The members’ meeting", "회원 모임"),
};

/** Names as each language writes them. A name typed on the page stays as it was typed. */
const NAMES = {
  Dami: t("Dami", "다미"), Goyo: t("Goyo", "고요"), Byeol: t("Byeol", "별"),
  Bom: t("Bom", "봄"), Garam: t("Garam", "가람"), Nuri: t("Nuri", "누리"),
};
export const nameOf = (name) => (Object.hasOwn(NAMES, name) ? NAMES[name] : t(name, name));
const both = (names) => t(names.map((name) => nameOf(name).en).join(", "), names.map((name) => nameOf(name).ko).join(", "));

const [TUE, SAT, NEXT] = DAYS;
/** `by` is whose handwriting the line is in. */
const firstLines = () => [
  { name: "Dami", by: "Dami", days: [TUE, SAT, NEXT], note: t("Any day.", "아무 날이나요."), struck: false },
  { name: "Goyo", by: "Goyo", days: [TUE, SAT, NEXT], note: t("Slowly, please.", "천천히 가요."), struck: false },
  { name: "Byeol", by: "Byeol", days: [SAT, NEXT], note: t("Not on a Tuesday.", "화요일은 안 돼요."), struck: false },
  { name: "Bom", by: "Byeol", days: [SAT, NEXT], note: t("She said maybe!", "아마 간대요!"), struck: false },
  { name: "Garam", by: "Garam", days: [TUE, SAT, NEXT], note: t("My knee. Next time.", "무릎이 아파서 다음에요."), struck: true },
  { name: "Nuri", by: "Nuri", days: [TUE, SAT], note: t("My sister marries on the 15th.", "15일은 언니 결혼식이에요."), struck: false },
];

export const RULES = [
  { id: "own-hand", by: "secretary", who: "everyone", when: { tag: "written-by-another" }, verdict: "hold", words: t("Nobody is signed up by somebody else.", "남이 대신 이름을 적지 않는다.") },
  { id: "four", by: "meeting", who: "everyone", when: { tag: "more-than-four" }, verdict: "hold", words: t("Four at most on one trip, so nobody walks at the back alone.", "한 번에 네 명까지만 간다. 뒤에서 혼자 걷는 사람이 없게.") },
];

const clean = (value, most) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, most) : "");

export class Board {
  /** :param options: storage, or null to keep nothing; isPerson, for tests. */
  constructor({ storage = null, isPerson } = {}) {
    this.storage = storage;
    this.listeners = [];
    this.gate = new PersonGate(isPerson ? { isPerson } : {});
    this.rules = new RuleBook({ gate: this.gate, rules: RULES });
    let saved = null;
    try { saved = JSON.parse(storage?.getItem(KEEP_KEY) || "null"); } catch { /* unreadable: start fresh */ }
    this.start(saved && Array.isArray(saved.lines) ? saved : null);
  }

  start(saved = null) {
    this.lines = saved?.lines || firstLines();
    this.replies = saved?.replies || {};
    this.letters = saved?.letters || {};
    this.pinned = saved?.pinned || null;
    this.seals = new SealDesk({
      gate: this.gate,
      writers: { notice: (payload, sealedBy) => { this.pinned = { ...payload, sealedBy }; return this.pinned; } },
      ruling: (draft) => this.tripRuling(draft.payload.day, draft.payload.names.length),
      drafts: saved?.drafts || [],
    });
    this.changed();
  }

  on(listener) { this.listeners.push(listener); }

  changed() {
    const { lines, replies, letters, pinned } = this;
    try { this.storage?.setItem(KEEP_KEY, JSON.stringify({ lines, replies, letters, pinned, drafts: this.draft ? [this.draft] : [] })); } catch { /* the page still works until it closes */ }
    for (const listener of this.listeners) listener();
  }

  // ---------------------------------------------------------------- the sheet

  /** Who may be counted for one day, by the club's own rules, and where that is written. */
  count(day) {
    const seen = this.lines.map((line, i) => ({ ...line, number: i + 1 })).filter((line) => !line.struck);
    const ticked = seen.filter((line) => line.days.includes(day));
    const ruled = ticked.map((line) => ({ line, ruling: this.rules.decide({ who: line.name, date: day, tags: line.by === line.name ? [] : ["written-by-another"] }) }));
    const own = ruled.filter(({ ruling }) => ruling.status !== "held").map(({ line }) => line);
    return {
      day,
      people: own.length,
      names: own.map((line) => line.name),
      numbers: own.map((line) => line.number),
      held: ruled.filter(({ ruling }) => ruling.status === "held").map(({ line, ruling }) => ({ name: line.name, by: line.by, number: line.number, rule: ruling.rules[0] })),
      cannot: seen.filter((line) => !line.days.includes(day) && line.by === line.name).map((line) => line.name),
      ruling: this.tripRuling(day, own.length),
    };
  }

  tripRuling(day, people) {
    return this.rules.decide({ who: "the trip", date: day, tags: people > 4 ? ["more-than-four"] : [] });
  }

  /** What is written at a place now. recheck() compares it with an old receipt. */
  readPlace(source, place) {
    if (!DAYS.includes(place)) return undefined;
    if (source === "sheet") return this.count(place).names;
    if (source === "centre") return this.centreSaid(place).status;
    return undefined;
  }

  receiptFor(source, day) {
    return receipt({ source, place: day, value: this.readPlace(source, day) });
  }

  isStale(made) {
    return recheck(made, (source, place) => this.readPlace(source, place)).status !== "same";
  }

  strike(index) {
    const line = this.lines[index];
    if (!line) return;
    line.struck = !line.struck;
    this.sheetChanged();
  }

  /** The person came and wrote the line again. Only the page's own button calls this. */
  rewrite(index) {
    const line = this.lines[index];
    if (!line) return;
    line.by = line.name;
    line.note = "";
    this.sheetChanged();
  }

  addLine({ name, days, ownHand }) {
    const written = clean(name, 20);
    const ticked = DAYS.filter((day) => days.includes(day));
    if (!written || !ticked.length) return { ok: false, reason: t("A line needs a name and at least one day.", "이름과 날을 하나 이상 적어 주세요.") };
    if (this.lines.length >= MOST_LINES) return { ok: false, reason: t("The sheet is full.", "종이가 가득 찼습니다.") };
    if (this.lines.some((line) => [line.name, ...Object.values(nameOf(line.name))].includes(written))) return { ok: false, reason: t("That name is on the sheet already.", "이미 적힌 이름입니다.") };
    this.lines.push({ name: written, by: ownHand ? written : ORGANISER, days: ticked, note: "", struck: false });
    this.sheetChanged();
    return { ok: true };
  }

  /** The sheet is the truth, so a waiting draft is written again from it. */
  sheetChanged() {
    this.refreshDraft();
    this.changed();
  }

  // ---------------------------------------------------------------- the centre's answers

  /**
   * Keep what the centre's own bridge returned. The page calls this, never a model, and
   * takes only the fields it knows: the reply is another site's data.
   */
  heard(action, args, result) {
    const day = args?.arrive;
    if (!DAYS.includes(day) || args.nights !== NIGHTS || !Number.isInteger(args.people) || !result || typeof result !== "object") return false;
    if (action === "check_open_dates") {
      this.replies[day] = {
        people: args.people,
        answer: result.ok !== true || typeof result.open !== "boolean" ? "refused" : result.open === true ? "open" : "full",
        full: Array.isArray(result.full) ? result.full.filter(isDate).slice(0, NIGHTS) : [],
        reason: result.ok === true ? "" : clean(result.reason, 160),
      };
    } else if (action === "request_stay") {
      const reference = clean(result.reference, 20);
      if (result.ok !== true || !/^L-\d{4}$/.test(reference)) return false;
      this.letters[day] = { reference, people: args.people };
    } else return false;
    this.sheetChanged();
    return true;
  }

  /** Where things stand with the centre for one day, for the people on the sheet now. */
  centreSaid(day) {
    const people = this.count(day).people;
    const reply = this.replies[day] || null;
    const letter = this.letters[day] || null;
    let status = "not-asked";
    if (letter) status = letter.people === people ? "letter" : "letter-for-other-number";
    else if (reply) status = reply.people === people ? reply.answer : "asked-for-other-number";
    return { status, reply, letter, people };
  }

  centreWords(day) {
    const { status, reply, letter, people } = this.centreSaid(day);
    const full = (reply?.full || []).map(dayName);
    if (status === "letter") return t(`A letter for ${people} is in the centre’s tray, number ${letter.reference}. A person there decides. It is not a booking yet.`, `센터 쟁반에 ${people}명 편지가 있습니다. 번호는 ${letter.reference}입니다. 센터 사람이 정하며, 아직 예약은 아닙니다.`);
    if (status === "letter-for-other-number") return t(`Letter ${letter.reference} asks for ${letter.people}, but the sheet now says ${people}. The centre needs to hear that.`, `편지 ${letter.reference}에는 ${letter.people}명인데 지금 종이에는 ${people}명입니다. 센터에 다시 알려야 합니다.`);
    if (status === "asked-for-other-number") return t(`We asked for ${reply.people}, but the sheet now says ${people}. Ask again.`, `${reply.people}명으로 물었는데 지금 종이에는 ${people}명입니다. 다시 물어야 합니다.`);
    if (status === "open") return t(`The centre’s calendar has room for ${people}. Nothing is held for us.`, `센터 달력에 ${people}명 자리가 있습니다. 맡아 둔 것은 아닙니다.`);
    if (status === "full") return t(`The centre has no room on ${full.map((day) => day.en).join(" and ") || "that day"}.`, `센터에 ${full.map((day) => day.ko).join(", ") || "그날"} 빈방이 없습니다.`);
    if (status === "refused") return t("The centre could not take that question.", "센터가 그 물음을 받지 못했습니다.");
    return t("The centre has not been asked yet.", "아직 센터에 묻지 않았습니다.");
  }

  // ---------------------------------------------------------------- the notice

  get draft() {
    return this.seals.list().find((one) => one.status === "draft") || null;
  }

  /** Every line comes from the sheet or from what the centre's bridge returned. */
  compose(day) {
    const counted = this.count(day);
    const when = dayName(day);
    const names = both(counted.names);
    const lines = [
      t(`${when.en}, two nights, at the centre at the end of the road.`, `${when.ko}부터 두 밤, 길 끝의 산속 센터입니다.`),
      t(`On the sheet in their own hand: ${names.en}. That is ${counted.people}.`, `직접 이름을 적으신 분: ${names.ko}. 모두 ${counted.people}명입니다.`),
    ];
    for (const { name, by } of counted.held) lines.push(t(`${nameOf(name).en}, ${nameOf(by).en} wrote your name. If you want to come, please write it yourself.`, `${nameOf(name).ko} 님, 이름을 ${nameOf(by).ko} 님이 적으셨습니다. 함께 가시려면 직접 적어 주세요.`));
    if (counted.cannot.length) lines.push(t(`Cannot come that day: ${both(counted.cannot).en}. Let us talk about it tonight.`, `그날 못 오시는 분: ${both(counted.cannot).ko}. 오늘 저녁에 이야기해요.`));
    lines.push(this.centreWords(day));
    return { day, names: counted.names, cannot: counted.cannot, lines };
  }

  /** Prepare the notice. Anyone may ask for it, a model included: a draft tells nobody. */
  draftNotice(day) {
    if (!DAYS.includes(day)) return { ok: false, reason: t("The sheet has no column for that day.", "종이에 그날 칸이 없습니다.") };
    if (!this.count(day).people) return { ok: false, reason: t("Nobody is on the sheet for that day in their own hand.", "그날 직접 이름을 적으신 분이 없습니다.") };
    if (this.draft) this.seals.discard(this.draft.id);
    this.seals.draft({ kind: "notice", payload: this.compose(day), receipts: [this.receiptFor("sheet", day), this.receiptFor("centre", day)] });
    this.changed();
    return { ok: true, draft: this.draft };
  }

  refreshDraft() {
    const { draft } = this;
    if (!draft) return;
    const now = this.compose(draft.payload.day);
    if (!now.names.length) this.seals.discard(draft.id);
    else if (JSON.stringify(now) !== JSON.stringify(draft.payload)) this.seals.revise(draft.id, now);
  }

  tear() {
    if (this.draft && this.seals.discard(this.draft.id)) this.changed();
  }

  /** Pin the notice. Only the organiser's own press on the button gets through. */
  press(id, version, event) {
    const day = this.seals.look(id)?.payload.day;
    const result = this.seals.press(id, version, this.gate.witness(event, "organiser"));
    if (result.ok) {
      this.pinned.receipts = [this.receiptFor("sheet", day), this.receiptFor("centre", day)];
      this.changed();
    }
    return result;
  }

  /** Whether the sheet or the centre's answer moved on after the notice was pinned. */
  pinnedIsStale() {
    return Boolean(this.pinned?.receipts?.some((made) => this.isStale(made)));
  }
}
