// Connects the official browser runtime, which this site shares with the centre's, to the
// board. The runtime runs the club's network with the visitor's own key, and when the
// note-taker calls in_place_desk it fetches and runs the centre's published network too.
import { board, settings } from "./js/room.js";
import { CENTRE_NETWORK, CENTRE_SITE } from "./js/centre.js";
import { S } from "./js/strings.js";
import { page } from "./js/page.js";
import { CentreLine } from "./js/centre.js";
import { say } from "../js/words.js";

export class NoteTaker {
  static async start() {
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("../runtime/index.js");
      const { engine } = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("../runtime/sandbox-worker.js", import.meta.url).href,
      });
      NoteTaker.listen(engine);
      const run = engine.runTurn.bind(engine);
      engine.runTurn = async (words, options) => {
        NoteTaker.bind(engine);
        const host = new URL(engine.top.llm.baseUrl, document.baseURI).host;
        const model = engine.modelOverride || engine.callerModel() || "";
        if (!await page.askSending({ host, model, words, earlier: engine.history?.length || 0 })) throw new Error(say(S.sendNo, settings.lang));
        return run(words, options);
      };
      // The runtime put its own prompt in the chat. Use the page's, which speaks both languages.
      CentreLine.useWindow((open, signal) => page.askWindow(open, signal));
      const ready = Boolean(engine.mockLLM || engine.publisherFundedLLM || (engine.byokKey && engine.byokKey !== "demo"));
      NoteTaker.tell(ready ? "hasKey" : "noKey");
      if (ready) {
        document.querySelector("#model").open = true;
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = say(S.greeting, settings.lang);
      }
      return engine;
    } catch (error) {
      NoteTaker.tell("failed");
      console.error("Runtime startup failed", error);
      return null;
    }
  }

  static tell(key) {
    const status = document.querySelector("#assistant-status");
    status.dataset.t = key;
    status.textContent = say(S[key], settings.lang);
  }

  /**
   * Give the named link its full address. links.json names the published desk; this page
   * asks the desk published beside it, so a copy in any folder talks to its own. The
   * closed peer list stays closed: this adds the one site named in links.json.
   */
  static bind(engine) {
    engine.top.network.setLink(CENTRE_NETWORK, `${CENTRE_SITE}${CENTRE_NETWORK}`);
    engine.runtimeAllowedPeers.add(new URL(CENTRE_SITE).origin);
  }

  /**
   * Put on the board what the centre's bridge itself returned while an agent used it. So
   * the slips and the notice rest on the centre's data, not on a model's account of it.
   */
  static listen(engine) {
    const execute = engine.actions.execute.bind(engine.actions);
    engine.actions.execute = async (plan, confirm, id) => {
      const receipts = await execute(plan, confirm, id);
      for (const [i, one] of (receipts || []).entries()) {
        const { entry, args } = plan[i];
        if (entry.network === CENTRE_NETWORK && one.status === "succeeded") board.heard(entry.name, args, one.result);
      }
      return receipts;
    };
  }
}

await NoteTaker.start();
