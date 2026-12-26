// In Place, version 0.1.0: receipts, human rules and a human seal for agentic websites.
// One file, no dependencies, works in a browser and in Node. MIT licence. See README.md.
//
// The module keeps three things out of a model's hands:
//   receipts  where a stated fact was read, so a person can look at the same place
//   rules     what is allowed on which day, written by a named role, only ever applied here
//   seals     the last yes: a draft becomes a record only through a person's own press
//
// The line it draws is between a person at the page and everything that is not one: a
// model, a script reacting to a model, another site's agent. It is not a login, and it
// does not stop a person from opening the browser console on their own page.

export const VERSION = "0.1.0";

const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const text = (value) => typeof value === "string" && value.trim().length > 0;

function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

// ---------------------------------------------------------------- receipts

/**
 * Make a receipt: the source, the place in it, and the value read there.
 *
 * :param input: {source, place, value} and an optional label for people.
 * :return: The frozen receipt.
 * :raises TypeError: When the source or the place is missing. A fact with no place to
 *   look at cannot have a receipt.
 */
export function receipt({ source, place, value, label } = {}) {
  if (!text(source) || !text(place)) throw new TypeError("A receipt needs a source and a place.");
  if (value === undefined) throw new TypeError("A receipt needs the value that was read.");
  const made = { source, place, value: copy(value) };
  if (label !== undefined) made.label = copy(label);
  return freeze(made);
}

/**
 * Read the same place again and compare.
 *
 * :param old: A receipt.
 * :param read: A function (source, place) that returns the value there now, or undefined
 *   when the place is gone.
 * :return: {status: "same" | "changed" | "gone", was, now}.
 */
export function recheck(old, read) {
  const now = read(old.source, old.place);
  if (now === undefined) return { status: "gone", was: old.value, now: undefined };
  const same = JSON.stringify(now) === JSON.stringify(old.value);
  return { status: same ? "same" : "changed", was: old.value, now: copy(now) };
}

// ---------------------------------------------------------------- people

// Read through the browser's own getters: they throw on an object that only looks like an event.
const eventPart = (name) => (typeof Event === "function" ? Object.getOwnPropertyDescriptor(Event.prototype, name)?.get : undefined);
const typeOf = eventPart("type");
const placeOf = eventPart("currentTarget");

/**
 * The default check: a real click that the browser made, while it is on a button.
 *
 * isTrusted alone is not enough. A plain object can claim it, and the browser also marks
 * events as trusted that a script set off, such as a focus after focus(), a load, or a
 * submit after requestSubmit(). A click from click() or dispatchEvent() is not trusted.
 */
export function pressedByHand(event) {
  try {
    if (typeOf.call(event) !== "click" || event.isTrusted !== true) return false;
    const place = placeOf.call(event);
    return place?.nodeType === 1 && place.localName === "button";
  } catch {
    return false;
  }
}

/**
 * Tells a person's own press from everything else.
 *
 * witness() turns the click on a button into a pass that works once. Call it in the
 * button's own click handler: after an await the event is no longer on the button.
 */
export class PersonGate {
  #passes = new WeakMap();
  #seen = new WeakSet();
  #isPerson;

  /**
   * :param options: isPerson(event), to replace the default check, pressedByHand, for
   *   example with one that also asks for a signed-in session.
   */
  constructor({ isPerson = pressedByHand } = {}) {
    this.#isPerson = isPerson;
  }

  /**
   * :param event: The click event of the press itself. A key press on a button makes one too.
   * :param role: Who is at the page, such as "Front desk".
   * :return: A one-time pass, or null when no person made the event.
   */
  witness(event, role) {
    if (!event || typeof event !== "object" || !text(role)) return null;
    if (this.#seen.has(event) || !this.#isPerson(event)) return null;
    this.#seen.add(event);
    const pass = Object.freeze({});
    this.#passes.set(pass, role);
    return pass;
  }

  /**
   * :return: The role behind the pass, or null when it is unknown or already used.
   */
  spend(pass) {
    if (!pass || typeof pass !== "object") return null;
    const role = this.#passes.get(pass) ?? null;
    this.#passes.delete(pass);
    return role;
  }
}

// ---------------------------------------------------------------- rules

const VERDICTS = ["hold", "allow"];

/**
 * Rules that people write and code applies.
 *
 * A rule says who, which day, and hold or allow. The book never fills a gap: when nobody
 * wrote a rule, decide() says "no-rule". It never picks a side: when two rules disagree,
 * it says "disagree" and returns both, and nothing passes until a person changes one.
 */
export class RuleBook {
  #rules = new Map();
  #gate;
  #next = 1;

  /**
   * :param options: gate, a PersonGate; and rules, the ones people already wrote.
   */
  constructor({ gate, rules = [] }) {
    if (!(gate instanceof PersonGate)) throw new TypeError("A rule book needs a PersonGate.");
    this.#gate = gate;
    for (const rule of rules) this.#put(RuleBook.check(rule));
  }

  /**
   * Check a rule's shape.
   *
   * :raises TypeError: When the rule is incomplete.
   */
  static check(rule) {
    if (!rule || !text(rule.id)) throw new TypeError("A rule needs an id.");
    if (!text(rule.by)) throw new TypeError("A rule needs the role of the person who wrote it.");
    if (!text(rule.who)) throw new TypeError("A rule needs to say who it is about, or \"everyone\".");
    if (!VERDICTS.includes(rule.verdict)) throw new TypeError("A rule's verdict is \"hold\" or \"allow\".");
    const when = rule.when || {};
    const kinds = ["date", "weekday", "tag"].filter((kind) => when[kind] !== undefined);
    if (kinds.length !== 1) throw new TypeError("A rule names exactly one of date, weekday or tag.");
    if (kinds[0] === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(when.date)) throw new TypeError("A rule's date is YYYY-MM-DD.");
    if (kinds[0] === "weekday" && !(Number.isInteger(when.weekday) && when.weekday >= 0 && when.weekday <= 6)) throw new TypeError("A rule's weekday is 0 (Sunday) to 6.");
    if (kinds[0] === "tag" && !text(when.tag)) throw new TypeError("A rule's tag is a word.");
    return rule;
  }

  #put(rule) {
    this.#rules.set(rule.id, freeze(copy(rule)));
  }

  /**
   * Write a rule. Needs a person's pass; the role on the pass becomes the author.
   *
   * :return: {ok: true, rule} or {ok: false, reason}.
   */
  write(rule, pass) {
    const role = this.#gate.spend(pass);
    if (!role) return { ok: false, reason: "no-person" };
    let id = rule?.id;
    while (!id || this.#rules.has(id)) id = `rule-${this.#next++}`;
    try {
      const made = RuleBook.check({ ...copy(rule), id, by: role });
      this.#put(made);
      return { ok: true, rule: copy(made) };
    } catch (error) {
      return { ok: false, reason: "bad-rule", detail: error.message };
    }
  }

  /** Take a rule down. Needs a person's pass. */
  remove(id, pass) {
    if (!this.#gate.spend(pass)) return { ok: false, reason: "no-person" };
    return this.#rules.delete(id) ? { ok: true } : { ok: false, reason: "unknown-rule" };
  }

  list() {
    return [...this.#rules.values()].map(copy);
  }

  /**
   * Apply the rules to one case.
   *
   * :param facts: {who, date, tags}: who it is about, the day, and words that describe it.
   * :return: {status: "no-rule" | "held" | "allowed" | "disagree", rules}.
   */
  decide({ who, date, tags = [] }) {
    const day = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(day.getTime())) throw new TypeError("decide() needs a date, YYYY-MM-DD.");
    const rules = this.list().filter((rule) => {
      if (rule.who !== "everyone" && rule.who !== who) return false;
      if (rule.when.date !== undefined) return rule.when.date === date;
      if (rule.when.weekday !== undefined) return rule.when.weekday === day.getUTCDay();
      return tags.includes(rule.when.tag);
    });
    const verdicts = new Set(rules.map((rule) => rule.verdict));
    let status = "no-rule";
    if (verdicts.size === 2) status = "disagree";
    else if (verdicts.has("hold")) status = "held";
    else if (verdicts.has("allow")) status = "allowed";
    return { status, rules };
  }
}

// ---------------------------------------------------------------- drafts and the seal

/**
 * Keeps drafts, and turns one into a record only when a person presses the seal.
 *
 * There is no other way in: writers are private, and press() is the only method that calls
 * one. A pass counts for the version the person looked at. If the draft changed in
 * between, the press is refused.
 */
export class SealDesk {
  #gate;
  #writers;
  #ruling;
  #drafts = new Map();
  #next;

  /**
   * :param options: gate, a PersonGate; writers, {kind: (payload, sealedBy) => record};
   *   ruling(draft), which returns a RuleBook decision or null when no rule can apply;
   *   and drafts, saved ones to start from.
   */
  constructor({ gate, writers, ruling = () => null, drafts = [] }) {
    if (!(gate instanceof PersonGate)) throw new TypeError("A seal desk needs a PersonGate.");
    this.#gate = gate;
    this.#writers = { ...writers };
    this.#ruling = ruling;
    this.#next = 1;
    for (const draft of drafts) {
      if (!Object.hasOwn(this.#writers, draft.kind)) continue;
      this.#drafts.set(draft.id, copy(draft));
      this.#next = Math.max(this.#next, Number(String(draft.id).replace(/\D/g, "")) + 1 || 1);
    }
  }

  /** Prepare a draft. Anyone may, a model included: a draft changes nothing. */
  draft({ kind, payload, receipts = [], from = "" }) {
    if (!Object.hasOwn(this.#writers, kind)) throw new TypeError(`Nothing here can keep a "${kind}".`);
    const made = {
      id: `draft-${this.#next++}`,
      version: 1,
      kind,
      payload: copy(payload),
      receipts: copy(receipts),
      from,
      status: "draft",
    };
    this.#drafts.set(made.id, made);
    return this.look(made.id);
  }

  /** Change a draft that is still a draft. Each change makes a new version. */
  revise(id, payload) {
    const draft = this.#drafts.get(id);
    if (!draft || draft.status !== "draft") return null;
    draft.payload = copy(payload);
    draft.version += 1;
    return this.look(id);
  }

  /** Tear a draft up. A sealed record is not a draft and stays. */
  discard(id) {
    const draft = this.#drafts.get(id);
    if (!draft || draft.status !== "draft") return false;
    return this.#drafts.delete(id);
  }

  /** A copy of the draft with the ruling that applies to it now. */
  look(id) {
    const draft = this.#drafts.get(id);
    if (!draft) return null;
    return { ...copy(draft), ruling: draft.status === "draft" ? this.#ruling(copy(draft)) : draft.ruling ?? null };
  }

  list() {
    return [...this.#drafts.keys()].map((id) => this.look(id));
  }

  /**
   * Press the seal.
   *
   * :param id: The draft.
   * :param version: The version the person looked at.
   * :param pass: From PersonGate.witness, made from the press itself.
   * :return: {ok: true, record, sealedBy} or {ok: false, reason, ruling?}. Reasons:
   *   "no-person", "unknown-draft", "already-sealed", "changed", "held", "disagree",
   *   "failed".
   */
  press(id, version, pass) {
    // Spend the pass first, so a refused press can never be replayed.
    const role = this.#gate.spend(pass);
    if (!role) return { ok: false, reason: "no-person" };
    const draft = this.#drafts.get(id);
    if (!draft) return { ok: false, reason: "unknown-draft" };
    if (draft.status !== "draft") return { ok: false, reason: "already-sealed" };
    if (draft.version !== version) return { ok: false, reason: "changed" };
    const ruling = this.#ruling(copy(draft));
    if (ruling && (ruling.status === "held" || ruling.status === "disagree")) {
      return { ok: false, reason: ruling.status, ruling };
    }
    let record;
    try {
      record = this.#writers[draft.kind](copy(draft.payload), role);
    } catch (error) {
      return { ok: false, reason: "failed", detail: String(error?.message || error) };
    }
    draft.status = "sealed";
    draft.sealedBy = role;
    draft.ruling = ruling;
    return { ok: true, record: copy(record) ?? null, sealedBy: role };
  }
}
