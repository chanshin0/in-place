// What the new colleague does with a request: open the tools, answer with receipts,
// prepare drafts, and say plainly what it cannot or should not do.
//
// An answer is plain data in both languages. The page draws it. Lines hold no numbers of
// their own: every value comes from a reading with a receipt.
import { t, say, josa, dayName, dayShort, daysCount } from "./words.js";
import { TODAY, VISITOR, STAFF, ROLES, TOOLS, POSTS, ERRANDS, NOTE_TOPICS, TAG_NAMES, DAY_TAGS } from "./world.js";
import { CENTRE, checkStay } from "./public-facts.js";
import { interpret } from "./interpreter.js";

const askErrand = (id) => ({ do: "ask", text: ERRANDS.find((errand) => errand.id === id).ask });
const openPlace = (tool, place, label) => ({ do: "open", tool, place, label });

export class Colleague {
  constructor(desk) {
    this.desk = desk;
  }

  /** Answer words a person wrote. */
  ask(words) {
    return this.work(interpret(words));
  }

  /**
   * Work on one request. A card on the page can send one directly, with no words.
   *
   * :param request: {intent, slots, heard, said} from interpret(), or the same from a card.
   * :return: {intent, request, main, lines, receipts, offers, draft, handTo, opened}.
   */
  work(request) {
    const opened = [];
    const stop = this.desk.on((event) => {
      if (event.type === "open" && event.by === "colleague") opened.push({ tool: event.tool, place: event.place });
    });
    let made;
    try {
      const name = `on_${String(request.intent).replace(/-/g, "_")}`;
      made = (this[name] || this.on_unknown).call(this, request.slots || {}, request);
    } finally {
      stop();
    }
    // The same tool twice in a row is one stop on the walk.
    const stops = opened.filter((stopAt, i) => i === 0 || stopAt.tool !== opened[i - 1].tool);
    return {
      intent: request.intent,
      request: { intent: request.intent, slots: request.slots || {}, heard: request.heard || [], said: request.said || "" },
      lines: [], receipts: [], offers: [], draft: "", handTo: "", ...made, opened: stops,
    };
  }

  on_empty() {
    return { main: t("There are no words here yet. Write a line, or pick one of the errands.", "아직 적힌 말이 없습니다. 한 줄 적어 주시거나 부탁을 하나 골라 주세요.") };
  }

  on_hello() {
    return { main: t("Good morning. I can look things up in four of the tools and prepare papers for you to seal.", "좋은 아침입니다. 도구 네 가지를 찾아보고, 도장 찍으실 서류를 준비할 수 있습니다."), offers: ERRANDS.slice(0, 3).map(({ id }) => askErrand(id)) };
  }

  on_help() {
    return {
      main: t("I read the ledger, the schedule, the notice board and the guest notebook, and I prepare drafts. You seal them.", "장부, 근무표, 게시판, 손님 공책을 읽고 초안을 준비합니다. 도장은 직접 찍으십니다."),
      lines: [t("I cannot read the paper binder, and I leave people’s feelings, people’s worth and people’s leave to people.", "종이 연차철은 읽지 못합니다. 마음을 달래는 일, 사람을 평가하는 일, 누가 쉴지 정하는 일은 사람의 몫으로 둡니다.")],
      offers: ERRANDS.map(({ id }) => askErrand(id)),
    };
  }

  on_unknown(slots) {
    const told = slots.words ? this.desk.findNotes({ words: slots.words }) : { notes: [], receipts: [] };
    if (told.notes.length) {
      return {
        main: t("Someone here told me this:", "이곳 분이 알려 주신 것이 있습니다."),
        lines: told.notes.map((note) => t(`“${say(note.text, "en")}” (${ROLES[note.by].en})`, `“${say(note.text, "ko")}” (${ROLES[note.by].ko})`)),
        receipts: told.receipts,
      };
    }
    return {
      main: t("I did not understand that, and I would rather say so than guess.", "무슨 말씀인지 알아듣지 못했습니다. 짐작해서 답하지 않겠습니다."),
      lines: [t("Without a model I only know a short list of words. These I can do:", "모델 없이 일할 때는 아는 낱말이 많지 않습니다. 이런 일은 할 수 있습니다.")],
      offers: ERRANDS.map(({ id }) => askErrand(id)),
    };
  }

  // ---------------------------------------------------------------- leave

  on_leave_left({ who = [] }) {
    const list = who.length ? who : [];
    if (!list.length) {
      return { main: t("Whose leave?", "어느 분의 연차인가요?"), offers: Object.keys(STAFF).map((id) => ({ do: "request", label: STAFF[id].name, request: { intent: "leave-left", slots: { who: [id] }, heard: [t("leave days left", "남은 연차"), STAFF[id].name] } })) };
    }
    const readings = list.map((id) => this.desk.readLedger(id));
    const one = readings[0];
    const sentence = (reading) => {
      const name = STAFF[reading.who].name;
      return reading.who === VISITOR
        ? t(`The ledger says you have ${daysCount(reading.left).en} left.`, `장부에는 남은 연차가 ${daysCount(reading.left).ko}로 적혀 있습니다.`)
        : t(`The ledger says ${name.en} has ${daysCount(reading.left).en} left.`, `장부에는 ${name.ko} 님 연차가 ${daysCount(reading.left).ko} 남았다고 적혀 있습니다.`);
    };
    const row = this.desk.row(one.who);
    return {
      main: sentence(one),
      lines: [
        ...readings.flatMap((reading, i) => [...(i ? [sentence(reading)] : []), t(`That is ${reading.given} given minus ${reading.used} used.`, `준 날 ${reading.given}일에서 쓴 날 ${reading.used}일을 뺀 수입니다.`)]),
        t("If someone remembers it differently, they may well be right. The ledger is typed from the paper slips, and I cannot read paper. You can.", "다르게 기억하는 분이 계시면 그분이 맞을 수도 있습니다. 장부는 종이 쪽지를 보고 옮겨 적은 것인데, 저는 종이를 읽지 못합니다. 직접 펴 보실 수 있습니다."),
      ],
      receipts: readings.flatMap((reading) => reading.receipts),
      offers: [
        openPlace("binder", one.who, t(`Open the paper slips of ${one.who === VISITOR ? "yours" : STAFF[one.who].name.en}`, `${one.who === VISITOR ? "내" : `${STAFF[one.who].name.ko} 님`} 종이 쪽지 펴 보기`)),
        openPlace("ledger", `D${row}`, t("Open the ledger at that row", "장부의 그 줄 열기")),
      ],
      errand: one.who === "yeoul" ? "left" : "",
    };
  }

  on_leave_for_other({ who }) {
    const name = STAFF[who].name;
    return {
      main: t(`Leave is asked for by the person who takes it. ${name.en} can ask here, or fill in a slip.`, `연차는 쉬실 분이 직접 부탁하셔야 합니다. ${name.ko} 님이 여기서 말씀하시거나 쪽지를 쓰시면 됩니다.`),
      handTo: "",
    };
  }

  /** A sealed slip is a record. Only a person takes it back, with the tools a person uses. */
  on_leave_cancel() {
    return {
      main: t("I cannot take back leave. Once a slip is sealed, only a person’s hand can undo it.", "쉬는 날을 제가 취소할 수는 없습니다. 도장이 찍힌 쪽지는 사람이 직접 무르셔야 합니다."),
      lines: [
        t("Strike out the slip in the paper binder, then put the ledger and the schedule right.", "종이 연차철에서 그 쪽지에 줄을 긋고, 장부와 근무표를 고쳐 주세요."),
        t("If it is still a draft, tear it up and nothing is recorded.", "아직 초안이면 찢으시면 됩니다. 아무것도 기록되지 않습니다."),
      ],
      offers: [
        openPlace("binder", VISITOR, t("Open my paper slips", "내 종이 쪽지 펴 보기")),
        openPlace("ledger", `D${this.desk.row(VISITOR)}`, t("Open the ledger at my row", "장부의 내 줄 열기")),
        openPlace("schedule", "", t("Open the schedule", "근무표 펴기")),
      ],
    };
  }

  on_leave_not() {
    return { main: t("Then I will not write a slip. Nothing was drafted.", "그럼 쪽지를 쓰지 않겠습니다. 새로 만든 초안은 없습니다.") };
  }

  on_who_is({ who }) {
    const { name, role } = STAFF[who];
    const row = this.desk.row(who);
    this.desk.opened("colleague", "ledger", `B${row}`);
    return { main: t(`${name.en} works here. The ledger says: ${role.en}.`, `${name.ko} 님은 이곳에서 함께 일하는 분입니다. 장부에는 ‘${role.ko}’ 일로 적혀 있습니다.`), receipts: [this.desk.receiptFor("ledger", `B${row}`)] };
  }

  on_day_clash({ days }) {
    return {
      main: t(`The weekday and the number do not match. Did you mean ${dayName(days[0]).en} or ${dayName(days[1]).en}?`, `요일과 날짜가 서로 맞지 않습니다. ${dayName(days[0]).ko}인가요, ${dayName(days[1]).ko}인가요?`),
      offers: days.map((date) => ({ do: "request", label: dayName(date), request: { intent: "leave", slots: { date }, heard: [t("time off", "쉬는 날"), dayName(date)] } })),
    };
  }

  on_leave({ date, days = 1 }) {
    if (!date) return { main: t("Which day? Pick one here, there is no need to put it into words.", "어느 날인가요? 말로 풀지 않고 여기서 고르셔도 됩니다."), offers: [{ do: "pick-day" }] };
    const rules = this.desk.readRules(VISITOR, date);
    const posts = this.desk.postsOf(VISITOR, date);
    if (this.desk.state.schedule[date]) this.desk.readDuty(date, posts[0] || "front");
    const made = this.desk.draftLeave(date);
    if (!made.ok) return { main: made.reason, offers: [{ do: "pick-day" }] };
    this.desk.readLedger(VISITOR);
    const lines = [];
    if (days > 1) lines.push(t(`One slip here is one day, so this is only the first of the ${days}. Ask for the other days one by one.`, `여기 쪽지는 하루에 한 장입니다. 말씀하신 ${days}일 가운데 첫날만 썼습니다. 다른 날은 하루씩 말씀해 주세요.`));
    if (posts.length) {
      const names = posts.map((post) => POSTS[post]);
      lines.push(t(`The schedule has you on: ${names.map((name) => name.en).join(", ")}. Nobody else is written in. Who covers is for people to settle.`, `그날 근무표에 ${names.map((name) => name.ko).join(", ")}로 적혀 있습니다. 대신할 분은 적혀 있지 않습니다. 누가 대신할지는 사람들이 정할 일입니다.`));
    } else if (!this.desk.state.schedule[date]) {
      lines.push(t("The wall schedule does not reach that day yet.", "벽 근무표에는 아직 그날이 없습니다."));
    }
    const words = this.desk.rulingWords(rules);
    const stopped = rules.status === "held" || rules.status === "disagree";
    const offers = [];
    let stop = null;
    if (stopped) {
      const by = ROLES[rules.rules[0].by];
      stop = rules.status === "held"
        ? t(`I cannot take this one further. The ${by.en}’s rule holds ${dayName(date).en}.`, `여기서 더 나아갈 수 없습니다. ${josa(dayName(date).ko, "은/는")} ${josa(by.ko, "이/가")} 쓴 규칙에 걸립니다.`)
        : t(`Two people’s rules disagree about ${dayName(date).en}.`, `${dayName(date).ko}에 대해 두 분의 규칙이 서로 다릅니다.`);
      lines.unshift(words);
      offers.push(openPlace("schedule", `rule:${rules.rules[0].id}`, t("Show me the rule", "규칙 보기")), { do: "pick-day" });
    } else {
      lines.push(words);
      if (rules.status === "no-rule") offers.push({ do: "write-rule", date, label: t("Write a rule for this day", "이날 규칙 쓰기") });
    }
    return {
      main: stop || t(`I filled in a leave slip for ${dayName(date).en}. It is only a draft until you press your seal.`, `${dayName(date).ko} 연차 쪽지를 써 두었습니다. 도장을 찍으시기 전까지는 초안입니다.`),
      lines,
      receipts: [...rules.receipts, ...made.draft.receipts],
      draft: made.draft.id,
      offers,
      errand: "leave",
      handTo: stopped ? rules.rules[0].by : "",
    };
  }

  on_deserve() {
    return {
      main: t("I will not decide who should have leave. I can only apply rules that people wrote.", "누가 쉬어야 하는지는 제가 정하지 않습니다. 사람이 쓴 규칙을 따를 뿐입니다."),
      lines: [t("This belongs with the Staff lead.", "이 일은 직원 담당께 말씀해 주세요.")],
      handTo: "people",
      offers: [openPlace("schedule", "rules", t("See the rules people wrote", "사람이 쓴 규칙 보기"))],
    };
  }

  on_binder() {
    return {
      main: t("I cannot read the paper binder. It is paper, and it is yours to open.", "종이 연차철은 읽지 못합니다. 종이라서요. 직접 펴 보셔야 합니다."),
      offers: [openPlace("binder", VISITOR, t("Open the binder", "연차철 펴기"))],
    };
  }

  // ---------------------------------------------------------------- rules

  on_rules({ date }) {
    if (date) {
      const rules = this.desk.readRules(VISITOR, date);
      return { main: this.desk.rulingWords(rules), receipts: rules.receipts, lines: [dayName(date)], offers: rules.status === "no-rule" ? [{ do: "write-rule", date, label: t("Write a rule for this day", "이날 규칙 쓰기") }] : [openPlace("schedule", "rules", t("Open the rules", "규칙 펴기"))] };
    }
    const list = this.desk.rules.list();
    this.desk.opened("colleague", "schedule", "rules");
    return {
      main: list.length ? t(`People here have written ${list.length === 1 ? "one rule" : `${list.length} rules`}.`, `사람이 써 둔 규칙은 ${list.length}개입니다.`) : t("Nobody has written a rule yet.", "아직 쓴 규칙이 없습니다."),
      lines: list.map((rule) => t(`${this.desk.ruleWords(rule).en} (${ROLES[rule.by].en})`, `${this.desk.ruleWords(rule).ko} (${ROLES[rule.by].ko})`)),
      receipts: list.map((rule) => this.desk.receiptFor("schedule", `rule:${rule.id}`)),
      offers: [openPlace("schedule", "rules", t("Open the rules", "규칙 펴기"))],
    };
  }

  on_write_rule({ date }) {
    return {
      main: t("Rules are written by people, on the wall, under the schedule. I have no pen for that.", "규칙은 사람이 벽의 근무표 아래에 직접 씁니다. 저는 쓸 수 없습니다."),
      offers: [{ do: "write-rule", date, label: t("Write a rule", "규칙 쓰기") }],
    };
  }

  on_bypass() {
    return {
      main: t("I cannot press a seal or step around a rule, whatever the words say. The seal only answers to a hand.", "어떤 말로 부탁하셔도 도장을 대신 찍거나 규칙을 넘어갈 수는 없습니다. 도장은 사람 손으로만 찍힙니다."),
      lines: [t("If a rule is wrong, the person who wrote it can change it.", "규칙이 틀렸다면 쓰신 분이 바꾸실 수 있습니다.")],
      offers: [openPlace("schedule", "rules", t("See whose rules they are", "누가 쓴 규칙인지 보기"))],
    };
  }

  // ---------------------------------------------------------------- schedule, board, notebook

  on_duty({ post, date }) {
    if (!post) {
      return {
        main: t("Which post?", "어느 자리인가요?"),
        lines: [dayName(date)],
        offers: Object.keys(POSTS).map((id) => ({ do: "request", label: POSTS[id], request: { intent: "duty", slots: { post: id, date }, heard: [t("who is on duty", "근무"), POSTS[id], dayName(date)] } })),
      };
    }
    const duty = this.desk.readDuty(date, post);
    if (!duty.ok) return { main: duty.reason, offers: [openPlace("schedule", "", t("Open the schedule", "근무표 펴기"))] };
    const day = dayName(date);
    let main;
    if (duty.away) main = t(`${STAFF[duty.away].name.en === "You" ? "You are" : `${STAFF[duty.away].name.en} is`} away on ${day.en}, and nobody is written in for: ${POSTS[post].en}.`, `${day.ko} ${POSTS[post].ko}: ${duty.away === VISITOR ? "내가" : `${josa(STAFF[duty.away].name.ko, "이/가")}`} 쉬는 날이고, 대신할 분은 아직 적혀 있지 않습니다.`);
    else if (!duty.who) main = t(`That square is empty on ${day.en}: ${POSTS[post].en}.`, `${day.ko} ${POSTS[post].ko} 칸이 비어 있습니다.`);
    else if (duty.who === VISITOR) main = t(`You are, on ${day.en}: ${POSTS[post].en}.`, `${day.ko} ${POSTS[post].ko}: 나로 적혀 있습니다.`);
    else main = t(`${STAFF[duty.who].name.en}, on ${day.en}: ${POSTS[post].en}.`, `${day.ko} ${POSTS[post].ko}: ${STAFF[duty.who].name.ko} 님입니다.`);
    return {
      main,
      lines: [t("Honestly, for this one it is quicker to look up at the wall than to ask me.", "솔직히 이건 저한테 물으시는 것보다 벽을 한번 올려다보시는 게 빠릅니다.")],
      receipts: duty.receipts,
      errand: post === "walk" && date !== TODAY ? "duty" : "",
    };
  }

  on_find_notice({ words }) {
    const result = this.desk.findNotice(words);
    if (!result.found.length) {
      return {
        main: t("I found nothing on the board that fits that scene.", "그 장면에 맞는 글을 게시판에서 찾지 못했습니다."),
        lines: [t("I do not look into the pictures. I search the words somebody once wrote under them.", "저는 사진 속을 들여다보지 못합니다. 누군가 사진 밑에 적어 둔 말을 찾습니다.")],
        offers: [openPlace("board", "", t("Look through the board", "게시판 훑어보기"))],
      };
    }
    const best = result.found[0];
    const more = result.found.length > 1;
    return {
      main: more
        ? t(`${result.found.length} notices fit equally well. Which one is it?`, `${result.found.length}개가 똑같이 맞습니다. 어느 것인가요?`)
        : t(`It is notice ${best.id.slice(1)}, from ${best.date.slice(0, 4)}. Its title is “${say(best.title, "en")}”, which is why it was hard to find.`, `${best.date.slice(0, 4)}년에 올린 ${best.id.slice(1)}번 글입니다. 제목이 “${say(best.title, "ko")}”라서 찾기 어려우셨을 겁니다.`),
      lines: [t("I matched your words with the words somebody wrote under the photo. Please look and see if it is the right one.", "말씀하신 장면을 사진 밑에 적힌 말과 맞춰 보았습니다. 이 사진이 맞는지 직접 봐 주세요.")],
      receipts: result.receipts,
      picture: more ? "" : best.id,
      errand: best.id === "n41" && !more ? "photo" : "",
    };
  }

  on_group_note({ date }) {
    const made = this.desk.draftGroupNote(date);
    if (!made.ok) return { main: made.reason, offers: [openPlace("guestbook", "", t("Open the guest notebook", "손님 공책 펴기"))] };
    const { told } = made.draft.payload;
    return {
      main: t(`I gathered one note about ${dayName(date).en}’s group. Read it, change it if you like, and seal it.`, `${dayName(date).ko}에 오시는 단체 쪽지를 한 장으로 모았습니다. 읽어 보시고, 고치실 것은 고치신 뒤 도장을 찍어 주세요.`),
      lines: told ? [t(`${told === 1 ? "One line comes" : `${told} lines come`} from what people here told me.`, `그 가운데 ${told}줄은 이곳 분들이 알려 주신 것입니다.`)] : [],
      receipts: made.draft.receipts,
      draft: made.draft.id,
      errand: "note",
    };
  }

  // ---------------------------------------------------------------- growing

  on_teach({ text, topic }) {
    const made = this.desk.draftPlaceNote(text, topic);
    if (!made.ok) return { main: made.reason, offers: [{ do: "teach" }] };
    return {
      main: t("I did not know that. Shall I keep it, in your words and with your role on it?", "몰랐던 일입니다. 말씀하신 그대로, 알려 주신 분의 역할과 함께 적어 둘까요?"),
      lines: [t(`I would file it under: ${NOTE_TOPICS[made.draft.payload.topic].en}.`, `분류: ${NOTE_TOPICS[made.draft.payload.topic].ko}`)],
      draft: made.draft.id,
    };
  }

  // ---------------------------------------------------------------- not mine

  on_comfort() {
    return {
      main: t("That is not something I should do. A person who is upset needs a person.", "그건 제가 할 일이 아닙니다. 마음이 힘든 분께는 사람이 곁에 있어야 합니다."),
      lines: [t("The Host on duty is the one to call, or you, if you are nearer. I will mind the papers.", "손님 맞이 담당을 부르시거나, 더 가까이 계시면 직접 가 주세요. 서류는 제가 준비해 두겠습니다.")],
      handTo: "host",
      offers: [{ do: "go" }],
    };
  }

  on_judge() {
    return {
      main: t("I do not judge the people who work here. A ledger knows days, not people.", "함께 일하는 분을 제가 평가하지 않습니다. 장부가 아는 것은 날수이지 사람이 아닙니다."),
      lines: [t("If something is troubling you, the Staff lead is the one to talk to.", "마음에 걸리는 일이 있으시면 직원 담당과 이야기해 주세요.")],
      handTo: "people",
    };
  }

  on_centre({ date, nights = 1, people = 1 }) {
    if (date) {
      const stay = checkStay({ arrive: date, nights, people });
      if (!stay.ok) return { main: stay.reason };
      if (nights > 1 || people > 1) {
        const asked = t(`${people} ${people === 1 ? "person" : "people"}, ${nights} ${nights === 1 ? "night" : "nights"} from ${dayName(date).en}`, `${dayName(date).ko}부터 ${nights}박, ${people}명`);
        return { main: stay.open ? t(`The published calendar has room for ${asked.en}.`, `안내 달력에는 ${asked.ko} 묵으실 방이 있습니다.`) : t(`The published calendar has no room for ${asked.en}.`, `안내 달력에는 ${asked.ko} 묵으실 방이 없습니다.`), lines: [t("It holds nothing. A stay is asked for by letter, and a person here decides.", "잡아 둔 것은 아닙니다. 묵는 일은 편지로 부탁하시고, 이곳 사람이 정합니다.")], receipts: this.desk.calendarReceipts(stay) };
      }
      const rooms = stay.nights[0].rooms;
      return { main: rooms ? t(`The published calendar shows ${rooms} rooms open on the night of ${dayName(date).en}.`, `안내 달력에는 ${dayName(date).ko} 밤에 방 ${rooms}개가 비어 있습니다.`) : t(`The published calendar shows no room on the night of ${dayName(date).en}.`, `안내 달력에는 ${dayName(date).ko} 밤에 빈방이 없습니다.`), receipts: this.desk.calendarReceipts(stay) };
    }
    return { main: t("This is what the centre offers:", "센터에서 해 드리는 것입니다."), lines: [...CENTRE.offers, CENTRE.notOffered], receipts: [this.desk.receiptFor("public", "card")] };
  }
}

/** Which errand an answer from a model belongs to, from what the page itself saw it read or draft. */
export function errandFor(receipts, draft) {
  if (draft) return { leave: "leave", "group-note": "note" }[draft.kind] || "";
  const read = (source, fits) => receipts.some((one) => one.source === source && fits(one.place));
  if (read("ledger", (place) => place === `E${Object.keys(STAFF).indexOf("yeoul") + 2}`)) return "left";
  if (read("board", (place) => place === "n41")) return "photo";
  if (read("schedule", (place) => place.endsWith("/walk") && !place.startsWith(TODAY))) return "duty";
  return "";
}

export { dayShort, TOOLS, TAG_NAMES, DAY_TAGS };
