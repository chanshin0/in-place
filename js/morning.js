// The one desk this page has. The page's own controls and the site actions share it.
import { Desk } from "./desk.js";
import { Colleague } from "./colleague.js";

function store() {
  try {
    const place = globalThis.localStorage;
    place?.getItem("in-place:morning");
    return place ?? null;
  } catch {
    return null;
  }
}

// Node 22 has a localStorage of its own behind a flag; only a browser page keeps state.
export const storage = typeof window === "undefined" ? null : store();
export const desk = new Desk({ storage });
export const colleague = new Colleague(desk);

const LANG_KEY = "in-place:lang";
export const settings = {
  lang: storage?.getItem(LANG_KEY) === "ko" ? "ko" : "en",
  setLang(lang) {
    settings.lang = lang === "ko" ? "ko" : "en";
    try { storage?.setItem(LANG_KEY, settings.lang); } catch { /* keep it for this visit only */ }
  },
};
