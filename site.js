// Connects the official browser runtime to the desk. The runtime runs the agent network
// with the visitor's own key; this file adds three things around it, without changing it:
//   1. before each message, the page shows what will leave the browser, and to whom;
//   2. the seal: when an agent asks for one, the paper is held out to the visitor;
//   3. the answer also appears on the desk, with receipts that the page itself collected.
import { App, h, S } from "./js/app.js";
import { desk, settings } from "./js/morning.js";
import { say } from "./js/words.js";
import { TurnReceipts, SealPasses } from "./site-actions.js";

export class AssistantMount {
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const { engine } = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = engine;
      AssistantMount.defaultReview = engine.onActionConfirm;
      engine.onActionConfirm = AssistantMount.review;
      const run = engine.runTurn.bind(engine);
      engine.runTurn = (words, options) => AssistantMount.turn(run, words, options);
      if (AssistantMount.needsKey(engine)) {
        AssistantMount.tell(status, "No key yet. The word list above does the listening.", "아직 키가 없습니다. 위의 낱말 목록이 듣습니다.");
      } else {
        AssistantMount.tell(status, "Your model is connected.", "모델이 연결되었습니다.");
        App.model = {
          running: false,
          host: AssistantMount.router(engine).host,
          name: AssistantMount.router(engine).model,
          send: (words) => AssistantMount.sendFromDesk(words),
        };
        App.listener = "model";
        App.drawPad();
      }
      return engine;
    } catch (error) {
      // The desk works without the runtime.
      AssistantMount.tell(status, "The runtime could not load. The desk above works without it.", "불러오지 못했습니다. 위의 접수대는 그대로 쓰실 수 있습니다.");
      console.error("Runtime startup failed", error);
      return null;
    }
  }

  /** Say it in both languages; the page shows the one in use. */
  static tell(status, en, ko) {
    status.replaceChildren(h("span", { "data-lang": "en" }, en), h("span", { "data-lang": "ko", lang: "ko" }, ko));
  }

  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  /** Where the next message goes. Never the key. */
  static router(engine) {
    const address = engine.top.llm.baseUrl;
    let host = address;
    try { host = new URL(address, document.baseURI).host; } catch { /* show it as it is */ }
    const model = engine.modelOverride || engine.callerModel() || "";
    return { host, model };
  }

  /** Hand the desk's own words to the runtime's chat, so there is one conversation. */
  static async sendFromDesk(words) {
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (!input || !send) return;
    input.value = words;
    send.click();
  }

  /** One message: show it, send it if the visitor agrees, put the answer on the desk. */
  static async turn(run, words, options) {
    if (!await AssistantMount.showSending(words)) throw new Error(say(S.sendNo, settings.lang));
    TurnReceipts.start();
    App.modelStarts(words);
    try {
      const result = await run(words, options);
      App.modelEnds({ text: AssistantMount.plain(result.text), receipts: TurnReceipts.list, drafts: TurnReceipts.drafts });
      return result;
    } catch (error) {
      App.modelEnds({ text: "", receipts: TurnReceipts.list, drafts: TurnReceipts.drafts, error: String(error.message || error) });
      throw error;
    }
  }

  /** The answer without Markdown marks or a CRUSE block. The desk shows it as plain text. */
  static plain(text) {
    return String(text || "").replace(/```cruse-ui[\s\S]*?```/g, "").replace(/\*\*|__|^#+ /gm, "").trim() || "…";
  }

  /** What will leave the browser with this message, before it does. */
  static showSending(words) {
    const { engine } = AssistantMount;
    const l = (value) => say(value, settings.lang);
    const { host, model } = AssistantMount.router(engine);
    const agents = engine.top.network.name;
    return new Promise((resolve) => {
      let agreed = false;
      const pair = (label, ...value) => h("div", {}, h("dt", {}, l(label)), h("dd", {}, ...value));
      const dialog = h("dialog", { class: "paper sending", "aria-labelledby": "sending-title" },
        h("h2", { id: "sending-title", tabindex: "-1", autofocus: true }, l(S.sendTitle)),
        h("dl", {},
          pair(S.sendTo, h("b", {}, host)),
          pair(S.sendModel, model || "—"),
          pair(S.sendWords, `“${words}”`),
          pair(S.sendHistory, `${engine.history?.length || 0} ${l(S.sendMessages)}`),
          pair(S.sendRules, h("a", { href: `${agents}.network.json`, target: "_blank", rel: "noopener" }, `${agents}.network.json`))),
        h("p", {}, l(S.sendLater)),
        h("div", { class: "row" },
          h("button", { type: "button", class: "button strong", onclick: () => { agreed = true; dialog.close(); } }, l(S.sendOk)),
          h("button", { type: "button", class: "button", onclick: () => dialog.close() }, l(S.sendNo))));
      dialog.addEventListener("close", () => { dialog.remove(); resolve(agreed); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  /**
   * The runtime asks before an irreversible action. For this page's seal, hold out the
   * draft itself. The visitor's press makes a pass for that draft and that version, and
   * without a pass the action can seal nothing.
   */
  static async review(items) {
    const own = (item) => item.origin === location.origin && item.action === "ask_for_seal";
    if (items.length > 1 && items.some(own)) throw new Error("Nothing ran. A seal is asked for on its own.");
    if (!own(items[0])) return AssistantMount.defaultReview(items);
    const { draftId, version } = items[0].arguments;
    const draft = desk.seals.look(draftId);
    const refusal = AssistantMount.refusal(draft, version);
    if (refusal) throw new Error(refusal);
    const pass = await App.holdOut(draft);
    if (pass) SealPasses.put(draftId, version, pass);
    return Boolean(pass);
  }

  /** Why this draft cannot be held out now, or "" when it can. */
  static refusal(draft, version) {
    const l = (value) => say(value, settings.lang);
    if (!draft) return l(desk.refusedWords({ reason: "unknown-draft" }));
    if (draft.status !== "draft") return l(desk.refusedWords({ reason: "already-sealed" }));
    if (draft.version !== version) return l(desk.refusedWords({ reason: "changed" }));
    if (["held", "disagree"].includes(draft.ruling?.status)) return l(desk.rulingWords(draft.ruling));
    return "";
  }
}

await AssistantMount.start();
