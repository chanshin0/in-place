// Turns every sheet in sheets.html into a PNG that Blender can put on paper.
//   PLAYWRIGHT=<folder that holds playwright-core> node art/textures/shoot.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(`${process.env.PLAYWRIGHT || process.cwd()}/x.js`)("playwright-core");
const out = fileURLToPath(new URL("../out/textures/", import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1700 } });
await page.goto(new URL("sheets.html", import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
for (const sheet of await page.$$(".t")) await sheet.screenshot({ path: `${out}${await sheet.getAttribute("id")}.png` });
await browser.close();
