// What other sites' agents get from this centre: two reads any passer-by could make, and
// one letter box. This module imports the public facts and nothing else. The ledger, the
// binder, the schedule, the rules and the staff are not in reach from here.
import { CENTRE, checkStay, MAX_NIGHTS, MAX_PEOPLE } from "../js/public-facts.js";
import { StayWindow } from "./stay-window.js";

const english = (value) => {
  if (Array.isArray(value)) return value.map(english);
  if (value && typeof value === "object") {
    if (Object.hasOwn(value, "en") && Object.hasOwn(value, "ko")) return value.en;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, english(item)]));
  }
  return value;
};

/** The public page shows the same facts to everyone, so every site may ask. */
const EVERY_SITE = ["*"];

export const stayFields = {
  arrive: { type: "string", format: "date", description: "Arrival day, YYYY-MM-DD, from 2027-04-24 to 2027-05-31." },
  nights: { type: "integer", minimum: 1, maximum: 14, description: `Nights, 1 to ${MAX_NIGHTS}.` },
  people: { type: "integer", minimum: 1, maximum: 40, description: `People, 1 to ${MAX_PEOPLE}.` },
};

export function registerActions(actions) {
  actions.register({
    name: "centre_facts",
    description: "What the centre offers guests, what it does not, and when rooms are ready. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ ok: true, ...english(CENTRE), page: new URL("../", import.meta.url).href }),
  });
  actions.register({
    name: "check_open_dates",
    description: "Whether the published calendar has room for a stay: arrival day, nights and people. Changes nothing and holds nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: EVERY_SITE,
    inputSchema: { type: "object", additionalProperties: false, required: ["arrive", "nights", "people"], properties: stayFields },
    execute: (args) => english(checkStay(args)),
  });
  actions.register(StayWindow.definition(stayFields));
}
