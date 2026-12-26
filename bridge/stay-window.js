// A stay request from another site's agent. It opens in this centre's own window, where
// the traveller reads it and signs a name. Then it is a letter in the desk's tray: a
// draft, not a booking. Someone at the desk has to seal it.
import { checkStay } from "../js/public-facts.js";
import { dayName } from "../js/words.js";
import { pressedByHand } from "../shared/in-place/in-place.js";

/** The words of the window, in the language the visitor chose for this site. */
const WORDS = {
  en: {
    title: "A letter to the centre",
    heading: "A letter to the centre at the end of the road",
    from: (caller) => `The assistant on ${caller} wrote this for you.`,
    line: ({ arrive, nights, people }) => `${dayName(arrive).en}, ${nights} ${nights === 1 ? "night" : "nights"}, ${people} ${people === 1 ? "person" : "people"}.`,
    note: "This is a request. A person at the front desk reads it and decides. This centre is invented, so nothing is really booked, and the letter stays in this browser.",
    name: "A name to call you by",
    leave: "Leave the letter",
    cancel: "Tear it up",
    torn: "Torn up. Nothing was left.",
    full: "The tray is full. Nothing was left.",
    left: "The letter is in the tray.",
    closing: (caller) => `This window closes now. ${caller} hears only the result.`,
  },
  ko: {
    title: "센터에 보내는 편지",
    heading: "길 끝 센터에 보내는 편지",
    from: (caller) => `${caller}의 도우미가 대신 적었습니다.`,
    line: ({ arrive, nights, people }) => `${dayName(arrive).ko}, ${nights}박, ${people}명.`,
    note: "부탁하는 편지입니다. 접수대에 있는 사람이 읽고 정합니다. 이 센터는 지어낸 곳이라 실제로 예약되는 것은 없고, 편지는 이 브라우저 안에만 남습니다.",
    name: "어떻게 불러 드릴까요?",
    leave: "편지 두기",
    cancel: "찢어 버리기",
    torn: "찢었습니다. 남은 것이 없습니다.",
    full: "쟁반이 가득 찼습니다. 편지를 두지 못했습니다.",
    left: "편지를 쟁반에 두었습니다.",
    closing: (caller) => `이 창은 이제 닫힙니다. ${caller}에는 결과만 전합니다.`,
  },
};

const LETTER_KEY = "in-place:letters";
const MOST_LETTERS = 5;

export class StayWindow {
  static definition(fields) {
    return {
      name: "request_stay",
      description: "Leave a letter asking for a stay. Call check_open_dates first. A window opens on the centre's own site, where the traveller reads the request and types a name, so never ask for names or contact details. It returns when they leave the letter or cancel. This is a request, not a booking: a person at the centre still has to seal it. Say so.",
      effect: "irreversible",
      availability: "bridge",
      // Any site may hand over a letter, as any passer-by may. The two people it needs,
      // the traveller in this window and the person at the desk, are both asked.
      callerOrigins: ["*"],
      confirmsInWindow: true,
      inputSchema: { type: "object", additionalProperties: false, required: ["arrive", "nights", "people"], properties: fields },
      execute: StayWindow.start,
    };
  }

  /** Read the tray. An unreadable tray counts as empty. */
  static waiting() {
    try {
      const list = JSON.parse(localStorage.getItem(LETTER_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  static start(args, context) {
    const stay = checkStay(args);
    if (!stay.ok) return { ok: false, reason: stay.reason.en };
    if (!stay.open) return { ok: false, reason: `No room on ${stay.full.join(", ")}.` };
    return new Promise((resolve) => StayWindow.show(args, StayWindow.host(context?.callerOrigin), resolve));
  }

  static host(origin) {
    try { return new URL(origin).host; } catch { return "another site"; }
  }

  static show(args, caller, resolve) {
    const make = (tag, text, className) => {
      const element = document.createElement(tag);
      if (text) element.textContent = text;
      if (className) element.className = className;
      return element;
    };
    let lang = "en";
    try { if (localStorage.getItem("in-place:lang") === "ko") lang = "ko"; } catch { /* English then */ }
    const words = WORDS[lang];
    document.documentElement.lang = lang;
    document.title = words.title;
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    document.head.append(sheet);
    document.body.className = "letter-page";

    const main = make("main", "", "letter paper");
    const heading = make("h1", words.heading);
    const from = make("p", words.from(caller));
    const lines = make("p", words.line(args), "letter-line");
    const note = make("p", words.note);
    const form = make("form");
    const label = make("label", words.name);
    const input = make("input");
    input.name = "name";
    input.maxLength = 40;
    input.autocomplete = "off";
    label.append(input);
    const row = make("div", "", "row");
    const leave = make("button", words.leave, "button strong");
    const cancel = make("button", words.cancel, "button");
    cancel.type = "button";
    row.append(leave, cancel);
    form.append(label, row);
    main.append(heading, from, lines, note, form);
    document.body.append(main);
    input.focus();

    let finished = false;
    const finish = (text, result) => {
      finished = true;
      main.replaceChildren(make("h1", text), make("p", words.closing(caller)));
      resolve(result);
    };
    cancel.addEventListener("click", () => {
      if (!finished) finish(words.torn, { ok: false, reason: "The traveller tore the letter up. Nothing was left at the desk." });
    });
    form.addEventListener("submit", (event) => event.preventDefault());
    // The click, not the submit: a script can set off a trusted submit with requestSubmit().
    leave.addEventListener("click", (event) => {
      if (finished || !pressedByHand(event) || !form.reportValidity()) return;
      const waiting = StayWindow.waiting();
      if (waiting.length >= MOST_LETTERS) {
        finish(words.full, { ok: false, reason: "The desk's letter tray is full. Nothing was left." });
        return;
      }
      const reference = `L-${Math.floor(1000 + Math.random() * 9000)}`;
      waiting.push({ arrive: args.arrive, nights: args.nights, people: args.people, name: input.value.trim().slice(0, 40), caller, reference });
      localStorage.setItem(LETTER_KEY, JSON.stringify(waiting));
      finish(words.left, {
        ok: true,
        reference,
        status: "waiting for a person's seal",
        note: "This is a request, not a booking. A person at the front desk decides.",
      });
    });
  }
}
