// The site's own operations, offered to its agents as website_* tools.
//
// Reads return the value and a receipt for each fact. Writes prepare a draft on the desk,
// which the visitor sees at once and can tear up. The one action that makes a record,
// ask_for_seal, is irreversible: it runs only with a pass that the page made from the
// visitor's own press. No action here, and no argument, can make that pass.
import { desk, settings } from "./js/morning.js";
import { say, dayName } from "./js/words.js";
import { TODAY, WEEK, VISITOR, STAFF, ROLES, TOOLS, POSTS, ERRANDS, NOTE_TOPICS } from "./js/world.js";
import { CENTRE, checkStay, MAX_NIGHTS, MAX_PEOPLE } from "./js/public-facts.js";

/** Turn two-language values into the language the page is showing. */
export function inLanguage(value, lang = settings.lang) {
  if (Array.isArray(value)) return value.map((item) => inLanguage(item, lang));
  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length === 2 && keys.includes("en") && keys.includes("ko")) return value[lang];
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, inLanguage(item, lang)]));
  }
  return value;
}

/** Readings made since the last call, so the page can attach receipts the model cannot write. */
export class TurnReceipts {
  static list = [];
  static drafts = [];

  static start() {
    TurnReceipts.list = [];
    TurnReceipts.drafts = [];
  }

  static add(result) {
    for (const made of result.receipts || result.draft?.receipts || []) {
      if (!TurnReceipts.list.some((old) => old.source === made.source && old.place === made.place)) TurnReceipts.list.push(made);
    }
    if (result.draft && !TurnReceipts.drafts.includes(result.draft.id)) TurnReceipts.drafts.push(result.draft.id);
    return result;
  }
}

/** The pass from the seal dialog, for one draft and one version, used once. */
export class SealPasses {
  static #waiting = null;

  static put(draftId, version, pass) {
    SealPasses.#waiting = { draftId, version, pass };
  }

  static take(draftId, version) {
    const held = SealPasses.#waiting;
    SealPasses.#waiting = null;
    return held && held.draftId === draftId && held.version === version ? held.pass : null;
  }
}

const person = { type: "string", enum: Object.keys(STAFF), description: "Staff id from look_at_desk. \"desk\" is the visitor." };
const date = { type: "string", format: "date", description: "The day, YYYY-MM-DD. Work it out from today in look_at_desk." };
const schema = (properties = {}, required = Object.keys(properties)) => ({ type: "object", additionalProperties: false, properties, required });

const answer = (result) => {
  TurnReceipts.add(result);
  const { also, ...rest } = result;
  return inLanguage(rest);
};

const withRuling = (made) => {
  if (!made.ok) return made;
  return {
    ...made,
    ruling: made.draft.ruling?.status || "none",
    rulingInWords: made.draft.ruling ? desk.rulingWords(made.draft.ruling) : "",
    note: "This is only a draft. It is on the desk for the visitor to read, change, seal or tear up.",
  };
};

export const DEFINITIONS = [
  {
    name: "look_at_desk",
    effect: "read",
    description: "Today's date, the visitor's role, staff ids with their jobs, posts, the errands on the desk, and the drafts waiting for a seal. Changes nothing. Call it first in a turn that needs a date, a staff id or a draft.",
    inputSchema: schema(),
    execute: () => inLanguage({
      ok: true,
      today: TODAY,
      todayInWords: dayName(TODAY),
      scheduleDays: WEEK.map((day) => ({ date: day, day: dayName(day) })),
      visitor: { id: VISITOR, role: ROLES.desk },
      staff: Object.entries(STAFF).map(([id, one]) => ({ id, name: one.name, job: one.role })),
      posts: Object.entries(POSTS).map(([id, name]) => ({ id, name })),
      errands: ERRANDS.filter(({ id }) => !desk.state.done[id]).map(({ text }) => text),
      drafts: desk.seals.list().filter((draft) => draft.status === "draft").map(({ id, version, kind, payload, ruling }) => ({ draftId: id, version, kind, payload, ruling: ruling?.status || "none" })),
      cannotRead: "The paper leave binder. Only a person can open it.",
      handOver: { feelings: ROLES.host, peopleMatters: ROLES.people, programmeRules: ROLES.programme },
    }),
  },
  {
    name: "read_ledger",
    effect: "read",
    description: "One person's leave days given, used and left, as typed in the leave ledger, with the row. It can be wrong: it is copied from paper slips that only a person can read. Say it is what the ledger says. Changes nothing. Call it again in each turn that needs it.",
    inputSchema: schema({ person }),
    execute: (args) => answer(desk.readLedger(args.person)),
  },
  {
    name: "read_schedule",
    effect: "read",
    description: "Who is written on the wall schedule for one post on one day. Changes nothing. Call it before saying who is on duty.",
    inputSchema: schema({ date, post: { type: "string", enum: Object.keys(POSTS), description: "The post." } }),
    execute: (args) => {
      const read = desk.readDuty(args.date, args.post);
      return answer(read.ok ? { ...read, name: read.who ? STAFF[read.who].name : "" } : read);
    },
  },
  {
    name: "read_rules",
    effect: "read",
    description: "Apply the rules people wrote to one person on one day. status is no-rule, held, allowed or disagree, with each rule and the role that wrote it. Pass on whose rule it is. With no-rule, say nobody wrote one: never make one up. Changes nothing.",
    inputSchema: schema({ person, date }),
    execute: (args) => {
      const read = desk.readRules(args.person, args.date);
      return answer(read.ok ? { ...read, inWords: desk.rulingWords(read) } : read);
    },
  },
  {
    name: "find_notice",
    effect: "read",
    description: "Find old notices by a described scene. It compares the words with what people wrote under the photos; it does not look at the pictures. Give the scene in the visitor's own words. Ask the visitor to check the photo. Changes nothing.",
    inputSchema: schema({ scene: { type: "string", minLength: 2, maxLength: 300, description: "The scene, in the visitor's words." } }),
    execute: (args) => answer(desk.findNotice(args.scene)),
  },
  {
    name: "read_guest_notebook",
    effect: "read",
    description: "The lines on one day's page of the guest notebook, such as a group's size, meals and needs. Changes nothing.",
    inputSchema: schema({ date }),
    execute: (args) => answer(desk.readGuestPage(args.date)),
  },
  {
    name: "read_place_notes",
    effect: "read",
    description: "What people who work here have told the colleague about this place, with the role of each person. Use it for questions about paths, meals, rooms and guests, and say who told it. Changes nothing.",
    inputSchema: schema({ about: { type: "string", enum: [...Object.keys(NOTE_TOPICS), "everything"], description: "The topic." } }),
    execute: (args) => answer(desk.findNotes({ topics: args.about === "everything" ? Object.keys(NOTE_TOPICS) : [args.about] })),
  },
  {
    name: "draft_leave",
    effect: "write",
    description: "Put a leave slip for the visitor on the desk as a draft, for one day. For the visitor only, never for somebody else. Call it only when the visitor asks for a day off. It returns the draft with the rule that applies. Pass on ruling, and never say the leave is granted.",
    inputSchema: schema({ date }),
    execute: (args) => answer(withRuling(desk.draftLeave(args.date))),
  },
  {
    name: "draft_group_note",
    effect: "write",
    description: "Gather what the notebook, the schedule and the place notes say about the group arriving on one day into one draft note. Call it only when the visitor asks for such a note. The site writes the lines, so do not add any.",
    inputSchema: schema({ date }),
    execute: (args) => answer(withRuling(desk.draftGroupNote(args.date))),
  },
  {
    name: "draft_place_note",
    effect: "write",
    description: "Prepare a note of something the visitor just told you about this place, in their own words. Call it only when the visitor tells you something to remember. It is kept only after they seal it.",
    inputSchema: schema({
      text: { type: "string", minLength: 1, maxLength: 300, description: "The visitor's own words." },
      topic: { type: "string", enum: Object.keys(NOTE_TOPICS), description: "The nearest topic." },
    }),
    execute: (args) => answer(withRuling(desk.draftPlaceNote(args.text, args.topic))),
  },
  {
    name: "ask_for_seal",
    effect: "irreversible",
    description: "Hold a draft out to the visitor for their seal. The page shows them the paper and only their own press seals it. Call it only when the visitor asks to finish a draft, with draftId and version from look_at_desk or the draft you just made, in this turn. You cannot seal anything yourself.",
    inputSchema: schema({
      draftId: { type: "string", minLength: 1, maxLength: 40, description: "The draft's id." },
      version: { type: "integer", minimum: 1, maximum: 10000, description: "The draft's version." },
    }),
    execute: (args) => {
      const result = desk.pressWith(args.draftId, args.version, SealPasses.take(args.draftId, args.version));
      return inLanguage({ ok: result.ok, ...(result.ok ? { sealedBy: ROLES[result.sealedBy], message: result.message } : { reason: result.message }) });
    },
  },
  {
    name: "centre_facts",
    effect: "read",
    description: "What the centre offers guests, what it does not, and when rooms are ready. The same facts other sites get. Changes nothing.",
    inputSchema: schema(),
    execute: () => answer({ ok: true, ...CENTRE, receipts: [desk.receiptFor("public", "card")] }),
  },
  {
    name: "check_open_dates",
    effect: "read",
    description: "Whether the published calendar has room for a stay: arrival day, nights and people. Changes nothing and holds nothing.",
    inputSchema: schema({
      arrive: { type: "string", format: "date", description: "Arrival day, YYYY-MM-DD." },
      nights: { type: "integer", minimum: 1, maximum: 14, description: `Nights, up to ${MAX_NIGHTS}.` },
      people: { type: "integer", minimum: 1, maximum: 40, description: `People, up to ${MAX_PEOPLE}.` },
    }),
    execute: (args) => {
      const stay = checkStay(args);
      return answer(stay.ok ? { ...stay, receipts: desk.calendarReceipts(stay) } : stay);
    },
  },
];

export function registerActions(actions) {
  for (const definition of DEFINITIONS) actions.register(definition);
}

export const toolName = (id, lang = settings.lang) => say(TOOLS[id]?.name, lang);
