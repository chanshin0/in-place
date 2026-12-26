// Run: node --test shared/in-place/in-place.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { VERSION, pressedByHand, receipt, recheck, PersonGate, RuleBook, SealDesk } from "./in-place.js";

const real = new WeakSet();
const press = () => { const event = {}; real.add(event); return event; };
const gate = () => new PersonGate({ isPerson: (event) => real.has(event) });
const hold = { id: "r1", by: "lead", who: "desk", when: { tag: "arrivals" }, verdict: "hold" };
const allow = { id: "r2", by: "other", who: "desk", when: { date: "2027-04-24" }, verdict: "allow" };

test("the module stands alone", async () => {
  const source = await readFile(new URL("./in-place.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^\s*import\b|\bfetch\(|\beval\(|document\.|localStorage/m);
  const schema = JSON.parse(await readFile(new URL("./schema.json", import.meta.url), "utf8"));
  assert.equal(schema.$id, `in-place/${VERSION}`);
});

test("a receipt needs a source, a place and a value, and cannot be altered", () => {
  assert.throws(() => receipt({ source: "ledger", value: 1 }), TypeError);
  assert.throws(() => receipt({ source: " ", place: "E4", value: 1 }), TypeError);
  assert.throws(() => receipt({ source: "ledger", place: "E4" }), TypeError);
  const value = { days: 10 };
  const made = receipt({ source: "ledger", place: "E4", value });
  value.days = 99;
  assert.equal(made.value.days, 10);
  assert.throws(() => { made.value.days = 11; }, TypeError);
});

test("recheck tells same, changed and gone apart", () => {
  const made = receipt({ source: "ledger", place: "E4", value: 10 });
  assert.equal(recheck(made, () => 10).status, "same");
  assert.deepEqual(recheck(made, () => 11), { status: "changed", was: 10, now: 11 });
  assert.equal(recheck(made, () => undefined).status, "gone");
  assert.equal(recheck(receipt({ source: "a", place: "b", value: 0 }), () => "").status, "changed");
});

test("the default gate refuses events a script can make", () => {
  const strict = new PersonGate();
  assert.equal(strict.witness(new Event("click"), "desk"), null);
  assert.equal(strict.witness(null, "desk"), null);
  const button = { nodeType: 1, localName: "button" };
  const real = new Event("click");
  const claims = { type: "click", isTrusted: true, currentTarget: button };
  for (const fake of [{ isTrusted: "true" }, { isTrusted: true }, claims, Object.create(real, { isTrusted: { value: true } }), new Proxy(real, { get: (_, name) => claims[name] })]) {
    assert.equal(strict.witness(fake, "desk"), null);
    assert.equal(pressedByHand(fake), false);
  }
});

test("a pass works once, one press gives one pass, and a made-up pass is worthless", () => {
  const one = gate();
  const event = press();
  const pass = one.witness(event, "desk");
  assert.equal(one.witness(event, "desk"), null);
  assert.equal(one.spend(pass), "desk");
  assert.equal(one.spend(pass), null);
  assert.equal(one.spend({}), null);
  assert.equal(one.spend("desk"), null);
  assert.equal(one.witness(press(), ""), null);
  assert.equal(gate().spend(one.witness(press(), "desk")), null, "a pass from another gate");
});

test("rules: none, held, allowed, and disagreement without a winner", () => {
  const book = new RuleBook({ gate: gate(), rules: [hold] });
  assert.deepEqual(book.decide({ who: "desk", date: "2027-04-26" }), { status: "no-rule", rules: [] });
  assert.equal(book.decide({ who: "desk", date: "2027-04-24", tags: ["arrivals"] }).status, "held");
  assert.equal(book.decide({ who: "sol", date: "2027-04-24", tags: ["arrivals"] }).status, "no-rule");
  const two = new RuleBook({ gate: gate(), rules: [hold, allow] });
  const both = two.decide({ who: "desk", date: "2027-04-24", tags: ["arrivals"] });
  assert.equal(both.status, "disagree");
  assert.equal(both.rules.length, 2);
  assert.equal(new RuleBook({ gate: gate(), rules: [allow] }).decide({ who: "desk", date: "2027-04-24" }).status, "allowed");
});

test("rules by weekday and for everyone", () => {
  const book = new RuleBook({ gate: gate(), rules: [{ id: "w", by: "lead", who: "everyone", when: { weekday: 0 }, verdict: "hold" }] });
  assert.equal(book.decide({ who: "sol", date: "2027-04-25" }).status, "held");
  assert.equal(book.decide({ who: "sol", date: "2027-04-26" }).status, "no-rule");
});

test("a rule needs a person, and the pass decides whose it is", () => {
  const one = gate();
  const book = new RuleBook({ gate: one, rules: [hold] });
  assert.equal(book.write({ ...allow, id: undefined }, null).reason, "no-person");
  assert.equal(book.write({ ...allow, id: undefined }, {}).reason, "no-person");
  const made = book.write({ ...allow, id: "r1", by: "Programme lead" }, one.witness(press(), "desk"));
  assert.equal(made.rule.by, "desk", "a claimed author is ignored");
  assert.notEqual(made.rule.id, "r1", "an existing rule is not overwritten");
  assert.equal(book.remove("r1", null).reason, "no-person");
  assert.equal(book.list().length, 2);
});

test("a malformed rule is refused", () => {
  const one = gate();
  const book = new RuleBook({ gate: one });
  const base = { who: "desk", when: { date: "2027-04-24" }, verdict: "hold" };
  for (const bad of [null, {}, { ...base, verdict: "maybe" }, { ...base, when: {} }, { ...base, when: { date: "24/4" } }, { ...base, when: { date: "2027-04-24", tag: "x" } }, { ...base, who: "" }, { ...base, when: { weekday: 7 } }]) {
    assert.equal(book.write(bad, one.witness(press(), "desk")).ok, false, JSON.stringify(bad));
  }
  assert.equal(book.list().length, 0);
});

test("changing what a book or a desk hands out changes nothing inside", () => {
  const book = new RuleBook({ gate: gate(), rules: [hold] });
  book.list()[0].verdict = "allow";
  assert.equal(book.list()[0].verdict, "hold");
  const seals = new SealDesk({ gate: gate(), writers: { slip: () => 1 } });
  const draft = seals.draft({ kind: "slip", payload: { day: 1 } });
  draft.status = "sealed";
  seals.look(draft.id).payload.day = 9;
  assert.equal(seals.look(draft.id).status, "draft");
  assert.equal(seals.look(draft.id).payload.day, 1);
});

test("only a person's press on the version they saw runs a writer, once", () => {
  const one = gate();
  const written = [];
  const seals = new SealDesk({ gate: one, writers: { slip: (payload, by) => { written.push([payload, by]); return payload; } } });
  const draft = seals.draft({ kind: "slip", payload: { day: 1 } });
  assert.equal(seals.press(draft.id, 1, null).reason, "no-person");
  assert.equal(seals.press(draft.id, 1, { role: "desk" }).reason, "no-person");
  seals.revise(draft.id, { day: 2 });
  assert.equal(seals.press(draft.id, 1, one.witness(press(), "desk")).reason, "changed");
  assert.equal(written.length, 0);
  assert.equal(seals.press(draft.id, 2, one.witness(press(), "desk")).ok, true);
  assert.equal(seals.press(draft.id, 2, one.witness(press(), "desk")).reason, "already-sealed");
  assert.deepEqual(written, [[{ day: 2 }, "desk"]]);
  assert.equal(seals.revise(draft.id, { day: 3 }), null);
  assert.equal(seals.discard(draft.id), false);
  assert.throws(() => seals.draft({ kind: "constructor", payload: {} }), TypeError);
});

test("a refused press spends the pass, so it cannot be replayed", () => {
  const one = gate();
  const seals = new SealDesk({ gate: one, writers: { slip: () => 1 } });
  const draft = seals.draft({ kind: "slip", payload: {} });
  const pass = one.witness(press(), "desk");
  assert.equal(seals.press("draft-99", 1, pass).reason, "unknown-draft");
  assert.equal(seals.press(draft.id, 1, pass).reason, "no-person");
});

test("a held or contradictory ruling stops even a person's press, and is read at that moment", () => {
  const one = gate();
  const book = new RuleBook({ gate: one });
  const seals = new SealDesk({ gate: one, writers: { slip: () => 1 }, ruling: () => book.decide({ who: "desk", date: "2027-04-24", tags: ["arrivals"] }) });
  const draft = seals.draft({ kind: "slip", payload: {} });
  book.write({ ...hold, id: undefined }, one.witness(press(), "lead"));
  assert.equal(seals.press(draft.id, 1, one.witness(press(), "desk")).reason, "held");
  book.write({ ...allow, id: undefined }, one.witness(press(), "desk"));
  assert.equal(seals.press(draft.id, 1, one.witness(press(), "desk")).reason, "disagree");
});

test("a writer that fails leaves the draft a draft", () => {
  const one = gate();
  const seals = new SealDesk({ gate: one, writers: { slip: () => { throw new Error("full"); } } });
  const draft = seals.draft({ kind: "slip", payload: {} });
  assert.equal(seals.press(draft.id, 1, one.witness(press(), "desk")).reason, "failed");
  assert.equal(seals.look(draft.id).status, "draft");
});
