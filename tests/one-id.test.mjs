import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// A layer drawn later once took the id of the region that is read out loud. The answer was
// then written over the picture, and nobody was told it.
for (const [page, scripts] of [
  ["index.html", ["js/app.js", "js/ending.js", "js/sheets.js", "js/live.js"]],
  ["walking-club/index.html", ["walking-club/js/page.js"]],
]) {
  test(`${page}: nothing a script draws takes an id the page already has`, () => {
    const inPage = [...readFileSync(page, "utf8").matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(inPage).size, inPage.length);
    const drawn = scripts.flatMap((file) => [...readFileSync(file, "utf8").matchAll(/\bid: "([\w-]+)"/g)].map((m) => m[1]));
    assert.deepEqual(drawn.filter((id) => inPage.includes(id)), []);
  });
}
