// What other sites' agents get from the club: what it is and how to join. This module
// imports the public facts and nothing else, so the sign-up sheet is out of reach.
import { CLUB, DAYS, NIGHTS } from "../js/public.js";

export const clubFacts = () => ({
  ok: true,
  ...Object.fromEntries(Object.entries(CLUB).map(([key, value]) => [key, value.en])),
  daysConsidered: DAYS,
  nights: NIGHTS,
});

export const CLUB_FACTS = {
  name: "club_facts",
  effect: "read",
  description: "What the club is, when it meets, the days it is considering for its trip, and how to join. No members' names. Changes nothing.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
};

export function registerActions(actions) {
  actions.register({ ...CLUB_FACTS, availability: "bridge", callerOrigins: ["*"], execute: () => ({ ...clubFacts(), page: new URL("../", import.meta.url).href }) });
}
