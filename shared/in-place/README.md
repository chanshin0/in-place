# In Place, the module

Version 0.1.0. One file, no dependencies, MIT. Runs in a browser and in Node.

An agentic website can already say things and do things. This module covers what a person
needs next to that: seeing where a stated fact is written, keeping rules in people's hands,
and giving the last yes themselves.

| Part | What it does | What it refuses |
|---|---|---|
| `receipt`, `recheck` | Ties a fact to a source, a place in it and the value read there, and reads that place again later | A fact with no place to look |
| `RuleBook` | Applies rules people wrote, and says whose they are | Filling a gap with a made-up rule. Choosing between two people |
| `PersonGate`, `SealDesk` | Turns a draft into a record on a person's own press, for the version they saw | A press a script made, a used pass, a changed draft, a held day |

## Use it

Copy `in-place.js` into your site.

```js
import { PersonGate, RuleBook, SealDesk, receipt, recheck } from "./in-place.js";

const gate = new PersonGate();   // one per page
const rules = new RuleBook({ gate, rules: [
  { id: "r1", by: "Programme lead", who: "desk", when: { tag: "arrivals" }, verdict: "hold" },
] });
const seals = new SealDesk({
  gate,
  writers: { leave: (slip, sealedBy) => saveLeave(slip, sealedBy) },   // yours, and private
  ruling: (draft) => rules.decide({ who: "desk", date: draft.payload.date, tags: tagsOf(draft.payload.date) }),
});

// In a site action. A model may call this: a draft changes nothing.
const draft = seals.draft({
  kind: "leave",
  payload: { date: "2027-04-26" },
  receipts: [receipt({ source: "ledger", place: "E2", value: 12, label: "Ledger, row 2, days left" })],
});

// In your page's click handler, never in a site action.
button.addEventListener("click", (event) => {
  const result = seals.press(draft.id, draft.version, gate.witness(event, "Front desk"));
  // { ok: true, record, sealedBy } or { ok: false, reason }
});

// Later: is it still what the source says?
recheck(draft.receipts[0], (source, place) => readCell(source, place));   // same, changed or gone
```

`press` answers with one of these reasons: `no-person`, `unknown-draft`, `already-sealed`,
`changed`, `held`, `disagree`, `failed`.

## With the official browser runtime

Mark the sealing action `irreversible`. In `engine.onActionConfirm`, show the draft itself,
take the pass from the visitor's press, and hand it to the action. Without a pass the action
does nothing, also when something else answered the confirmation. This site does it in
[`site.js`](../../site.js) (`review`) and [`site-actions.js`](../../site-actions.js)
(`SealPasses`).

Collect receipts in your action's code and show them yourself. A receipt a model typed is
not a receipt.

## Shapes

[`schema.json`](schema.json) describes `receipt`, `rule` and `draft` as JSON Schema 2020-12.
They hold plain data, so you can store them or pass them to another site.

A rule names one of `date`, `weekday` (0 is Sunday) or `tag` (a word your site puts on a
day). Its verdict is `hold` or `allow`. When rules disagree, `decide` returns `disagree`
with both, and nothing can be sealed until a person changes one.

## Limits

- `PersonGate` takes only a click that the browser itself made, on a button. `isTrusted` alone
  would not do: the browser also trusts a focus, a load or a `requestSubmit()` that a script
  set off, and a plain object can claim the mark. The unit tests cover the made-up objects; the
  browser cases were tried in Chrome.
- It keeps a model and its tools from sealing. It does not protect you from hostile code
  already running in your own page: that code can write to your data directly, or wait for a
  click on another button. Keep such code out, and check again on your server.
- It is not a login. The role is the one your page passes in. Where roles matter, give the gate
  your own `isPerson` that checks a signed-in session, and check again on your server.
- Automation that drives a real browser from outside makes trusted events. So does a person
  who presses without reading.
- Someone with the console open on their own page can change their own page.
- Rules are deliberately small: one person or everyone, one day or kind of day.

## Tests

`node --test shared/in-place/in-place.test.mjs`

## Versions

The version is `VERSION` in the module and `$id` in the schema. A change to a shape or a
reason raises the minor number until 1.0, and the major number after.
