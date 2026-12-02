import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the `enabled` switch of the plugin.
//
// The project sets `revealjs-spotlight: { enabled: true }`. A deck that sets
// `enabled: false` overrides it, and the plugin adds nothing to that deck. A
// deck without the key starts the plugin with the options of the extension.

const [enabledTarget, disabledTarget] = process.argv.slice(2);
if (!enabledTarget || !disabledTarget) {
  console.error(
    "Usage: node enabled-check.mjs <enabled-html-file> <disabled-html-file>",
  );
  process.exit(2);
}

const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function inspect(browser, target) {
  const { url, close } = await serveDeck(target);
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  const state = await page.evaluate(() => ({
    containers: document.querySelectorAll("#spotlight").length,
    canvases: document.querySelectorAll("#spotlight canvas").length,
    cursor: getComputedStyle(document.querySelector(".reveal")).cursor,
    size: Reveal.getConfig().spotlight?.size,
  }));
  check(errors.length === 0, `${target}: page errors: ${errors.join("; ")}`);
  await page.close();
  await close();
  return state;
}

const browser = await chromium.launch();
const enabled = await inspect(browser, enabledTarget);
const disabled = await inspect(browser, disabledTarget);
await browser.close();

check(enabled.containers === 1, "enabled deck: expected one spotlight container");
check(enabled.canvases >= 1, "enabled deck: expected a spotlight canvas");
check(enabled.size === 60, "enabled deck: the default size did not reach the plugin");

check(disabled.containers === 0, "disabled deck: a spotlight container exists");
check(disabled.canvases === 0, "disabled deck: a spotlight canvas exists");
check(disabled.cursor !== "none", "disabled deck: the cursor is hidden");

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: enabled switch behaves as expected.");
