// Run against a local preview with Playwright. Frame times vary by device;
// the regression is whether scrolling alone opens any milestone previews.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.SPIDER_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.SPIDER_BROWSER_EXECUTABLE,
});

try {
  const page = await browser.newPage({ viewport: { width: 1060, height: 800 } });
  await page.goto(process.env.SPIDER_BASE_URL || "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("html.lenis:not(.portfolio-loading, .lenis-stopped)");
  const rail = page.getByRole("region", { name: "Journey by month" });
  const first = rail.getByRole("button").first();
  const tip = page.locator("body > [data-side]");
  await rail.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  // The first bar can be wider than the rail. Hover its visible part without
  // asking Playwright to scroll the horizontal timeline to center the bar.
  const bar = await first.boundingBox();
  const bounds = await rail.boundingBox();
  const left = Math.max(bar.x, bounds.x);
  const right = Math.min(bar.x + bar.width, bounds.x + bounds.width);
  await page.mouse.move((left + right) / 2, bar.y + bar.height / 2);
  await tip.waitFor();
  const start = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await tip.waitFor({ state: "detached" });
  await page.waitForFunction(
    (y) => scrollY > y && !document.documentElement.classList.contains("lenis-scrolling"),
    start,
  );

  // Leave the pointer at the first bar's screen coordinates. Include both
  // directions and allow pending hover timers to fire after the last frame.
  const result = await rail.evaluate(async (el, start) => {
    const crossed = new Set();
    let previews = 0;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.matches?.("[data-side]")) previews++;
        }
      }
    });
    observer.observe(document.body, { childList: true });
    const onOver = (event) => {
      const button = event.target.closest("button");
      if (button) crossed.add(button);
    };
    el.addEventListener("pointerover", onOver);
    const frame = () => new Promise(requestAnimationFrame);
    for (const to of [start - 90, start + el.clientHeight, start]) {
      const from = scrollY;
      const begin = await frame();
      let progress;
      do {
        progress = Math.min(1, ((await frame()) - begin) / 900);
        scrollTo(0, from + (to - from) * progress);
      } while (progress < 1);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
    observer.disconnect();
    el.removeEventListener("pointerover", onOver);
    return { crossed: crossed.size, previews };
  }, start);
  assert.ok(result.crossed >= 2, "the cursor crossed multiple milestones");
  assert.equal(result.previews, 0, "scrolling alone must not open previews");

  await rail.focus();
  await page.keyboard.press("Tab");
  await tip.waitFor();
  assert.ok(await first.evaluate((el) => el === document.activeElement));
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "detached" });
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  console.log("Journey hover, scroll, keyboard and dialog passed", result);
} finally {
  await browser.close();
}
