// The one board this page has. The page's own buttons and the site actions share it.
import { Board } from "./board.js";

function store() {
  try {
    globalThis.localStorage.getItem("slow-walkers:board");
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

const storage = typeof window === "undefined" ? null : store();
export const board = new Board({ storage });

// The same key as the centre's site. When both live on one host, a visitor picks the
// language once, and the centre's letter window opens in it.
const LANG_KEY = "in-place:lang";
export const settings = {
  lang: storage?.getItem(LANG_KEY) === "ko" ? "ko" : "en",
  setLang(lang) {
    settings.lang = lang === "ko" ? "ko" : "en";
    try { storage?.setItem(LANG_KEY, settings.lang); } catch { /* for this visit only */ }
  },
};
