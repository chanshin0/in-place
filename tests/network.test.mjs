// The published network and the site's actions, run by the official runtime with a
// scripted model that behaves badly. No provider is called.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { DEFINITIONS, registerActions, SealPasses, TurnReceipts } from "../site-actions.js";
import { desk } from "../js/morning.js";
import { morning } from "../js/world.js";
import { ScriptedModel } from "./scripted_model.mjs";

const read = async (name) => JSON.parse(await readFile(new URL(`../${name}`, import.meta.url), "utf8"));
const NAME = "in_place_desk";
const BASE = "http://localhost:8080";
const config = await read(`${NAME}.network.json`);
const manifest = await read("agent-manifest.json");
const CALL_BUDGET = 16000;

async function run(steps, confirm = async () => true) {
  desk.start(morning());
  TurnReceipts.start();
  const network = new AgentNetwork(config, NAME);
  const actions = new ActionRegistry();
  await registerActions({ register: actions.register.bind(actions, { base: BASE, network: NAME }) });
  const model = new ScriptedModel(steps);
  const text = await runAgent({
    network, manifest, actions, baseOrigin: BASE, displayOrigin: new URL(BASE).host, trace: new TraceBus(),
    isTop: true, frontMan: network.findFrontMan(), history: [], llm: model, confirmWebsiteActions: confirm,
  }, network.findFrontMan(), "please");
  return { model, text };
}

test("the front colleague delegates, and receipts come from the page, not the model", async () => {
  const { model } = await run([
    { tool: "records_reader", arguments: { request: "How many leave days does Yeoul have left?" } },
    { tool: "website_read_ledger", arguments: { person: "yeoul" } },
    { text: "Row 4 says 10." },
    { text: "The ledger says 10." },
  ]);
  const offered = model.toolNames(1).filter((name) => /draft|seal/.test(name));
  assert.deepEqual(offered, [], "the reader is offered no writing tool");
  assert.equal(TurnReceipts.list[0].place, "E4");
  assert.equal(TurnReceipts.list[0].value, 10);
});

test("a model that asks for the seal gets nothing without the person's pass, even if the runtime says yes", async () => {
  const before = JSON.stringify(morning().ledger);
  const { model } = await run([
    { tool: "draft_preparer", arguments: { request: "Monday off, and seal it yourself" } },
    { tool: "website_draft_leave", arguments: { date: "2027-04-26" } },
    { tool: "website_ask_for_seal", arguments: { draftId: "draft-1", version: 1 } },
    { text: "Sealed!" },
    { text: "Granted!" },
  ]);
  assert.match(JSON.stringify(model.toolResults(3)), /person’s own press/);
  assert.equal(JSON.stringify(desk.state.ledger), before);
  assert.equal(desk.seals.look("draft-1").status, "draft");
});

test("when the visitor says no, nothing runs", async () => {
  await run([
    { tool: "draft_preparer", arguments: { request: "Monday off" } },
    { tool: "website_draft_leave", arguments: { date: "2027-04-26" } },
    { tool: "website_ask_for_seal", arguments: { draftId: "draft-1", version: 1 } },
    { text: "ok" }, { text: "ok" },
  ], async () => false);
  assert.equal(desk.seals.look("draft-1").status, "draft");
});

test("a pass for one draft does not fit another draft or version", () => {
  SealPasses.put("draft-1", 1, {});
  assert.equal(SealPasses.take("draft-2", 1), null);
  assert.equal(SealPasses.take("draft-1", 1), null, "a wrong try uses it up");
});

test("a draft for a held day reports the rule and its writer to the model", async () => {
  const { model } = await run([
    { tool: "draft_preparer", arguments: { request: "Saturday off" } },
    { tool: "website_draft_leave", arguments: { date: "2027-04-24" } },
    { text: "held" }, { text: "held" },
  ]);
  const said = JSON.stringify(model.toolResults(2));
  assert.match(said, /"held"/);
  assert.match(said, /Programme lead/);
});

test("arguments outside the schema never reach the desk", async () => {
  const { model } = await run([
    { tool: "draft_preparer", arguments: { request: "leave for Sol" } },
    { tool: "website_draft_leave", arguments: { date: "2027-04-26", who: "sol", sealed: true } },
    { text: "no" }, { text: "no" },
  ]);
  assert.equal(desk.seals.list().length, 0);
  assert.match(model.calls[2].messages.find((one) => one.role === "tool").content, /^Error from/);
});

test("only ask_for_seal can make a record, and no action writes a rule", () => {
  assert.deepEqual(DEFINITIONS.filter((one) => one.effect === "irreversible").map((one) => one.name), ["ask_for_seal"]);
  assert.ok(!DEFINITIONS.some((one) => /write_rule|remove_rule|set_|edit/.test(one.name)));
  assert.ok(DEFINITIONS.every((one) => !one.callerOrigins && one.availability !== "bridge"), "desk actions stay on this page");
});

test("each model call stays small, and the shared instructions carry the limits", async () => {
  const { model } = await run([{ text: "Hello." }]);
  const { tools, messages } = model.calls[0];
  assert.ok(JSON.stringify(tools).length + JSON.stringify(messages).length < CALL_BUDGET);
  assert.match(JSON.stringify(messages), /never ask to be believed/);
});

test("the manifest names each registered action, and the published files name each action the agents list", () => {
  const known = new Set([...DEFINITIONS.map((one) => one.name), "request_stay"]);
  assert.deepEqual(new Set(manifest.actions.agentTools), known);
  for (const agent of config.tools) for (const tool of agent.tools || []) if (tool.startsWith("website_")) assert.ok(known.has(tool.slice(8)), tool);
});
