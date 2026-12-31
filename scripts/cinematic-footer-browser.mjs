/** Run against a local preview with Playwright. Frame times are diagnostic:
 * compare runs on the same device, with no build or hot reload in progress.
 * FOOTER_BASE_URL, SPIDER_PLAYWRIGHT_MODULE and SPIDER_BROWSER_EXECUTABLE are optional.
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.SPIDER_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const base = process.env.FOOTER_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.SPIDER_BROWSER_EXECUTABLE,
});

async function check(viewport, touch) {
  const page = await browser.newPage({
    viewport,
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${base}/#hackathon-journey`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("[data-footer-stage][data-3d-bands]");
  await page.waitForSelector(
    "html.lenis:not(.portfolio-loading, .lenis-stopped)",
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    scrollTo({
      top: document.documentElement.scrollHeight - 2.4 * innerHeight,
      behavior: "instant",
    });
  });

  const footer = page.locator("[data-cinematic-footer]");
  const portrait = footer.locator("[data-footer-portrait]");
  const bands = footer.locator("[data-footer-bands] canvas");
  const rotation = async (expected) => {
    const moving = await bands.evaluate(async (canvas) => {
      const sample = document.createElement("canvas");
      const context = sample.getContext("2d");
      const snapshot = () => {
        context.clearRect(0, 0, sample.width, sample.height);
        context.drawImage(canvas, 0, 0, sample.width, sample.height);
        return sample.toDataURL();
      };
      const before = snapshot();
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
      return snapshot() !== before;
    });
    assert.equal(
      moving,
      expected === "running",
      `Expected ${expected} lettering`,
    );
  };
  await page.waitForSelector("[data-footer-stage]:not([data-in-view])");
  await rotation("paused");
  if (!touch) await page.mouse.move(viewport.width / 2, viewport.height / 2);
  // Start above the footer so the first pass includes painting the photo and type.
  for (const entering of [true, false, true]) {
    const result = await footer.evaluate(async (el, entering) => {
      const frame = () => new Promise(requestAnimationFrame);
      const end = document.documentElement.scrollHeight - innerHeight;
      const from = scrollY;
      const to = entering ? end : end - 1.4 * innerHeight;
      const intervals = [];
      let previous = await frame();
      const start = previous;
      do {
        const now = await frame();
        const progress = Math.min(1, (now - start) / 1100);
        scrollTo({ top: from + (to - from) * progress, behavior: "instant" });
        intervals.push(now - previous);
        previous = now;
      } while (previous - start < 1100);
      await frame();
      await frame();
      const box = el.getBoundingClientRect();
      const plane = el
        .querySelector("[data-footer-plane]")
        .getBoundingClientRect();
      intervals.sort((a, b) => a - b);
      return {
        frames: intervals.length,
        over32ms: intervals.filter((ms) => ms > 32).length,
        p95ms: Math.round(intervals[Math.floor(intervals.length * 0.95)]),
        worstMs: Math.round(intervals.at(-1)),
        height: box.height,
        offset: (plane.top - box.top) / box.height,
        bottomGap: plane.bottom - innerHeight,
      };
    }, entering);
    console.log(viewport, entering ? "enter" : "leave", result);
    assert.ok(Math.abs(result.height - viewport.height) < 2);
    assert.ok(Math.abs(result.offset - (entering ? 0 : -0.23)) < 0.01);
    if (entering) assert.ok(Math.abs(result.bottomGap) < 2);
    await rotation(entering ? "running" : "paused");
    assert.equal(await portrait.getAttribute("data-tilting"), null);
  }

  // Verify that the parallax actually follows a reversal partway through the
  // reveal. Keep geometry reads out of the frame timing loop above.
  for (const progress of [0.5, 0.25, 0.75, 1]) {
    const offset = await footer.evaluate(async (el, progress) => {
      const end = document.documentElement.scrollHeight - innerHeight;
      scrollTo({
        top: end - (1 - progress) * innerHeight,
        behavior: "instant",
      });
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const box = el.getBoundingClientRect();
      const plane = el
        .querySelector("[data-footer-plane]")
        .getBoundingClientRect();
      return (plane.top - box.top) / box.height;
    }, progress);
    assert.ok(Math.abs(offset + 0.23 * (1 - progress)) < 0.01);
  }

  // A retracted mobile toolbar can leave more room than the small viewport.
  if (touch) {
    const compact = await page.addStyleTag({
      content: "[data-footer-plane] { min-block-size: 90svh }",
    });
    await footer.evaluate((el) =>
      el.scrollIntoView({ block: "end", behavior: "instant" }),
    );
    await page.waitForFunction(() => {
      const panel = document.querySelector("[data-footer-plane]");
      const bounds = panel.getBoundingClientRect();
      return (
        bounds.height < innerHeight && Math.abs(bounds.bottom - innerHeight) < 2
      );
    });
    await compact.evaluate((el) => el.remove());
    await footer.evaluate((el) =>
      el.scrollIntoView({ block: "end", behavior: "instant" }),
    );
  } else {
    // Only real pointer movement should raise the photo under the cursor.
    await portrait.hover({ position: { x: 20, y: 20 } });
    await page.waitForSelector("[data-footer-portrait][data-tilting]");
    await page.mouse.move(10, 10);
    await page.waitForFunction(() => {
      const frame = document.querySelector("[data-footer-portrait]");
      const card = frame.querySelector("[data-footer-card]");
      return !frame.hasAttribute("data-tilting") && !card.style.transform;
    });
  }

  const pause = footer.getByRole("button", { name: "Pause text rotation" });
  await pause.click();
  await rotation("paused");
  const next = footer.getByRole("button", { name: "Show next footer image" });
  if (await next.count()) {
    if (touch) await next.tap();
    else
      await next.evaluate((button) => {
        button.click();
        button.click();
      });
    await page.waitForSelector('[data-current="true"] [data-footer-photo="1"]');
    await page.waitForSelector("[data-footer-background]", {
      state: "detached",
    });
    await rotation("paused");
  }
  await footer.getByRole("button", { name: "Play text rotation" }).click();
  await rotation("running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await pause.waitFor({ state: "hidden" });
  await rotation("paused");
  assert.equal(
    await footer
      .locator("[data-footer-plane]")
      .evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await check({ width: 1366, height: 768 }, false);
  await check({ width: 390, height: 844 }, true);
  await check({ width: 1920, height: 1080 }, false);
} finally {
  await browser.close();
}
