// Stand-ins the tests share. A "press" here plays the browser's trusted event: the tests
// give the desk an isPerson check that knows it, as no page code can.
import { Desk } from "../js/desk.js";

export class Presses {
  static #real = new WeakSet();

  /** A person's press. */
  static person() {
    const event = { type: "click" };
    Presses.#real.add(event);
    return event;
  }

  /** What a script can make: an event that only claims to be trusted. */
  static script() {
    return { type: "click", claimsToBeTrusted: true };
  }

  static isPerson(event) {
    return Presses.#real.has(event);
  }
}

export class Shelf {
  constructor(items = {}) { this.items = { ...items }; }
  getItem(key) { return this.items[key] ?? null; }
  setItem(key, value) { this.items[key] = String(value); }
  removeItem(key) { delete this.items[key]; }
}

export const newDesk = (storage = null) => new Desk({ storage, isPerson: Presses.isPerson });
