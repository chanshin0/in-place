// Read before the page is drawn, so that only the pictures in the visitor's language are fetched.
// js/morning.js keeps the same setting.
try { if (localStorage.getItem("in-place:lang") === "ko") document.documentElement.lang = "ko"; } catch { /* English then */ }
