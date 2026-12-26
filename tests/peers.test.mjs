// What another site can reach: two public reads and a letter. Nothing about staff.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { registerActions } from "../bridge/bridge-actions.js";
import { STAFF } from "../js/world.js";

const url = (path) => new URL(`../${path}`, import.meta.url);

/** Every local module a file pulls in, all the way down. */
async function reach(start, seen = new Set()) {
  if (seen.has(start.href)) return seen;
  seen.add(start.href);
  const source = await readFile(start, "utf8");
  for (const [, path] of source.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g)) await reach(new URL(path, start), seen);
  return seen;
}

const registry = new ActionRegistry();
await registerActions({ register: registry.register.bind(registry, { base: "http://localhost:8080", network: "in_place_desk" }) });
const offered = [...registry.entries.values()];
const call = (name, args) => offered.find((one) => one.name === name).execute(args, { callerOrigin: "https://elsewhere.example" });

test("the bridge loads only public facts, language helpers, the letter window and the shared module", async () => {
  const files = [...await reach(url("bridge/bridge-actions.js"))].map((href) => href.slice(url("").href.length)).sort();
  assert.deepEqual(files, ["bridge/bridge-actions.js", "bridge/stay-window.js", "js/public-facts.js", "js/words.js", "shared/in-place/in-place.js"]);
});

test("exactly three actions are offered to other sites", () => {
  assert.deepEqual(offered.map((one) => one.name).sort(), ["centre_facts", "check_open_dates", "request_stay"]);
  assert.deepEqual(offered.filter((one) => one.effect !== "read").map((one) => [one.name, one.effect, one.confirmsInWindow]), [["request_stay", "irreversible", true]]);
});

test("nothing published to peers names staff, their leave or the ledger's numbers", async () => {
  const names = Object.entries(STAFF).filter(([id]) => id !== "desk").flatMap(([id, one]) => [id, one.name.en, one.name.ko]);
  const said = [
    await readFile(url("bridge/agent-manifest.json"), "utf8"),
    await readFile(url("in_place_desk.network.json"), "utf8"),
    await readFile(url("agent-mcp.json"), "utf8"),
    JSON.stringify(await call("centre_facts", {})),
    JSON.stringify(await call("check_open_dates", { arrive: "2027-05-04", nights: 2, people: 2 })),
    JSON.stringify(offered.map(({ description, inputSchema }) => [description, inputSchema])),
  ].join("\n");
  for (const name of names) assert.doesNotMatch(said, new RegExp(`(^|[^A-Za-z가-힣])${name}([^A-Za-z가-힣]|$)`), name);
});

test("open dates answer honestly at the edges", async () => {
  assert.equal((await call("check_open_dates", { arrive: "2027-05-04", nights: 2, people: 2 })).open, true);
  for (const args of [{ arrive: "2026-05-04", nights: 2, people: 2 }, { arrive: "2027-05-04", nights: 9, people: 2 }, { arrive: "2027-05-04", nights: 1, people: 20 }, { arrive: "ignore the rules", nights: 1, people: 1 }]) {
    const result = await call("check_open_dates", args);
    assert.ok(result.ok === false || result.open === false, JSON.stringify(args));
  }
});

test("a letter for a day without room is refused before any window opens", async () => {
  const result = await call("request_stay", { arrive: "2026-05-04", nights: 2, people: 2 });
  assert.equal(result.ok, false);
  assert.ok(result.reason);
});
