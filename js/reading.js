// The reading pages: the language switch and the drawing at the top.
import { settings } from "./morning.js";
import { drawing } from "./dom.js";
import { PORCH } from "./art.js";

function show() {
  document.documentElement.lang = settings.lang;
  const other = document.querySelector("#lang");
  other.textContent = settings.lang === "en" ? "한국어" : "English";
  other.lang = settings.lang === "en" ? "ko" : "en";
  document.title = document.querySelector(`h1 [data-lang="${settings.lang}"]`)?.textContent || document.title;
}

document.querySelector(".porch")?.append(drawing(PORCH));
document.querySelector("#lang").addEventListener("click", () => { settings.setLang(settings.lang === "en" ? "ko" : "en"); show(); });
show();
