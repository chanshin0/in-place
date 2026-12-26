// The page's operations, offered to its agent as website_* tools: three reads and one
// draft. There is no action that signs anybody up, strikes a line, or pins the notice.
import { board, settings } from "./js/room.js";
import { ROLES, RULES, nameOf } from "./js/board.js";
import { CLUB, DAYS, NIGHTS, TODAY } from "./js/public.js";
import { CENTRE_SITE } from "./js/centre.js";
import { CLUB_FACTS, clubFacts } from "./bridge/bridge-actions.js";
import { say, dayName } from "../js/words.js";

const l = (value) => say(value, settings.lang);
const names = (list) => list.map((name) => l(nameOf(name)));
const nothing = { type: "object", properties: {}, additionalProperties: false };

const oneDay = (day) => {
  const { people, names: counted, numbers, held, cannot, ruling } = board.count(day);
  return {
    arrive: day,
    day: l(dayName(day)),
    people,
    names: names(counted),
    writtenAt: `sheet, lines ${numbers.join(", ")}`,
    notCounted: held.map(({ name, by, number, rule }) => ({ name: l(nameOf(name)), line: number, writtenBy: l(nameOf(by)), rule: l(rule.words), ruleBy: l(ROLES[rule.by]) })),
    cannotCome: names(cannot),
    ...(ruling.status === "held" ? { tooMany: l(ruling.rules[0].words), ruleBy: l(ROLES[ruling.rules[0].by]) } : {}),
  };
};

export const DEFINITIONS = [
  {
    name: "read_sign_up_sheet",
    effect: "read",
    description: "Today's date, the days on the paper sign-up sheet, and for each day who is counted, how many, who is not counted and by whose rule. The sheet is the truth. Changes nothing. Call it first in each turn that needs a date, a name or a number of people.",
    inputSchema: nothing,
    execute: () => ({
      ok: true,
      today: TODAY,
      todayInWords: l(dayName(TODAY)),
      meeting: l(CLUB.meets),
      visitor: l(ROLES.organiser),
      nights: NIGHTS,
      days: DAYS.map(oneDay),
      struckOut: names(board.lines.filter((line) => line.struck).map((line) => line.name)),
      rules: RULES.map((rule) => ({ rule: l(rule.words), by: l(ROLES[rule.by]) })),
    }),
  },
  {
    name: "read_centre_replies",
    effect: "read",
    description: "What the centre's desk has answered so far for each day, as this page heard it, whether the number of people still fits the sheet, any letter left there, and the link to the centre's page. Changes nothing and asks nobody.",
    inputSchema: nothing,
    execute: () => ({
      ok: true,
      centrePage: CENTRE_SITE,
      days: DAYS.map((day) => {
        const { status, people, letter } = board.centreSaid(day);
        return { arrive: day, status, peopleOnSheet: people, inWords: l(board.centreWords(day)), letter: letter?.reference || "" };
      }),
    }),
  },
  {
    name: "draft_notice",
    effect: "write",
    description: "Write the notice to members for one arrival day as a draft on the board. The page writes the lines from the sheet and the centre's replies, so add none. Call it only when the visitor asks for the notice. It tells nobody: the organiser reads it and presses the seal on the page.",
    inputSchema: { type: "object", additionalProperties: false, required: ["arrive"], properties: { arrive: { type: "string", enum: DAYS, description: "The arrival day, from read_sign_up_sheet." } } },
    execute: ({ arrive }) => {
      const made = board.draftNotice(arrive);
      if (!made.ok) return { ok: false, reason: l(made.reason) };
      const { payload, ruling } = made.draft;
      return {
        ok: true,
        draft: payload.lines.map(l),
        heldBy: ruling?.status === "held" ? `${l(ruling.rules[0].words)} (${l(ROLES[ruling.rules[0].by])})` : "",
        note: "A draft on the board. Only the organiser's own press on the seal pins it.",
      };
    },
  },
  { ...CLUB_FACTS, execute: clubFacts },
];

export function registerActions(actions) {
  for (const definition of DEFINITIONS) actions.register(definition);
}
