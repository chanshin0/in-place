// Plays a neighbouring site: talks to this centre only through its action bridge, with the
// official runtime's own bridge client, and shows the raw replies.
import { ActionBridgeClient } from "../runtime/action-transport.js";
import { h } from "./dom.js";

const bridge = new URL("../bridge/action-bridge.html", import.meta.url).href;
const base = new URL("../", import.meta.url).href;

async function call(type, payload, popup = false) {
  const client = new ActionBridgeClient(bridge, "In Place, the front desk");
  try {
    await client.connect(popup);
    return await client.request(type, payload);
  } finally {
    client.dispose();
  }
}

const execute = (name, args, popup) => call("execute", { name, args, requestId: `${name}-${Date.now()}-${Math.random()}`, slyData: {} }, popup);

function show(target, sent, result) {
  target.hidden = false;
  target.textContent = `→ ${sent}\n← ${result}`;
}

async function tell(target, name, args, popup = false) {
  const sent = `${name} ${JSON.stringify(args)}`;
  show(target, sent, "…");
  try {
    show(target, sent, JSON.stringify(await execute(name, args, popup), null, 2));
  } catch (error) {
    show(target, sent, `Error: ${error.message}`);
  }
}

const list = document.querySelector("#catalog");
try {
  const catalog = await call("catalog");
  list.append(h("ul", { class: "refs" }, catalog.map((one) => h("li", {}, h("code", {}, one.name), ` (${one.effect})`, h("p", { class: "small", lang: "en" }, one.description)))));
} catch (error) {
  list.append(h("p", {}, `The bridge did not answer: ${error.message}`));
}

document.querySelector("#dates").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const args = { arrive: form.get("arrive"), nights: Number(form.get("nights")), people: Number(form.get("people")) };
  const letter = event.submitter?.value === "letter";
  tell(document.querySelector("#dates-out"), letter ? "request_stay" : "check_open_dates", args, letter);
});

document.querySelector("#refused").addEventListener("click", (event) => {
  const { name, args } = event.target.dataset;
  if (name) tell(document.querySelector("#refused-out"), name, JSON.parse(args));
});

document.querySelector("#snippet").textContent = `"tools": ["${base}in_place_desk"]
"link_labels": { "${base}in_place_desk": "In Place, the front desk" }

"allowed_peers": ["${location.origin}"]`;
