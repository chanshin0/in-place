// The line to the centre's site. It is another website with its own network and rules, so
// this page reaches it only through the action bridge it publishes, with the official
// runtime's own client. No model is involved here.
import { ActionBridgeClient, setActionWindowPrompt } from "../../runtime/action-transport.js";

/** Where the neighbour lives, from this folder. Move the two sites apart, change this. */
export const CENTRE_SITE = new URL("../../", import.meta.url).href;
export const CENTRE_NETWORK = "in_place_desk";
const BRIDGE = new URL("bridge/action-bridge.html", CENTRE_SITE).href;
const POPUP = "popup,width=700,height=720";

export class CentreLine {
  static #straightAway = false;

  /**
   * Decide how the centre's own window opens. From this page's button it opens at once.
   * When an agent asks for it, `ask` shows a dialog first: a browser opens a window only
   * from a person's click.
   */
  static useWindow(ask) {
    setActionWindowPrompt((info) => {
      const open = () => window.open(info.url, "_blank", POPUP);
      if (CentreLine.#straightAway) {
        const popup = open();
        if (popup) return Promise.resolve(popup);
      }
      return ask(open, info.signal);
    });
  }

  /**
   * Call one action the centre shares.
   *
   * :param name: check_open_dates (a hidden frame) or request_stay (the centre's window).
   * :return: The centre's reply, as data.
   */
  static async call(name, args) {
    const client = new ActionBridgeClient(BRIDGE, "In Place, the front desk");
    try {
      CentreLine.#straightAway = name === "request_stay";
      const connecting = client.connect(name === "request_stay");
      CentreLine.#straightAway = false;
      await connecting;
      return await client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} });
    } finally {
      client.dispose();
    }
  }
}
