// Run against a local preview. Use the same Playwright overrides as the other
// homepage browser checks. No system clipboard or external mail client is used.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.SPIDER_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.SPIDER_BROWSER_EXECUTABLE,
});

async function verify(mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
  });
  await page.addInitScript(() => {
    localStorage.setItem("portfolio:language", "hi-Latn");
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(text) {
          if (window.denyClipboard)
            throw new Error("Clipboard permission denied");
          window.copiedEmail = text;
        },
      },
    });
  });
  await page.goto(process.env.SPIDER_BASE_URL || "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  const section = page.getByRole("region", { name: "My Hackathon Scrapbook" });
  const heading = section.getByRole("heading", {
    name: "My Hackathon Scrapbook",
    exact: true,
  });
  const title = heading.getByRole("button", {
    name: "Scrapbook: Shuffle photos",
    exact: true,
  });
  const current = section.locator(
    '#hackathon-photo-collection [aria-current="true"]',
  );
  await title.waitFor();
  await section.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView({ behavior: "instant" });
  });
  const stage = section.locator("[data-hackathon-photo-stage]");
  const height = await section.evaluate((el) => el.offsetHeight);
  const initial = await current.getAttribute("aria-label");
  for (const text of ["My Hackathon", "Shuffle photos"]) {
    const plainText = heading.getByText(text, { exact: true });
    assert.ok(await plainText.evaluate((el) => !el.closest("button, a")));
    if (mobile) await plainText.tap();
    else await plainText.click();
    assert.equal(await current.getAttribute("aria-label"), initial);
    assert.equal(
      await stage.locator("[data-hackathon-print]").getAttribute("data-phase"),
      "flat",
    );
  }
  for (const action of ["camera", "badge", "keyboard"]) {
    const previous = await current.getAttribute("aria-label");
    if (action === "keyboard") {
      await title.press("Enter");
      assert.ok(await title.evaluate((el) => el === document.activeElement));
    } else {
      const target =
        action === "camera"
          ? title.locator("svg").first()
          : title.getByText("Scrapbook", { exact: true });
      if (mobile) await target.tap();
      else await target.click();
    }
    await page.waitForFunction((before) => {
      const selected = document.querySelector(
        '#hackathon-photo-collection [aria-current="true"]',
      );
      return selected && selected.ariaLabel !== before;
    }, previous);
    assert.equal(await stage.locator("img").count(), 1);
    assert.equal(
      await current.locator("img").getAttribute("src"),
      await title.locator("img").getAttribute("src"),
    );
    assert.equal(await section.evaluate((el) => el.offsetHeight), height);
    if (mobile)
      assert.equal(await stage.getAttribute("data-paper-ready"), "false");
  }

  const copy = section.getByRole("button", { name: "Copy email" });
  const status = section.getByRole("status");
  const email = await copy.getAttribute("title");
  await copy.click();
  const copied = section.getByRole("button", { name: "Email copied" });
  await copied.waitFor();
  assert.equal(await page.evaluate(() => window.copiedEmail), email);
  assert.equal(await status.textContent(), "Email copied");
  await page.evaluate(() => {
    window.denyClipboard = true;
  });
  await copied.click();
  const fallback = section.getByRole("link", { name: "Email me" });
  assert.equal(await fallback.getAttribute("href"), `mailto:${email}`);
  assert.equal(await status.textContent(), "Could not copy");
  await page.close();
}

try {
  await verify(false);
  await verify(true);
  console.log(
    "Scrapbook shuffle, keyboard, touch, reduced motion and Hinglish email checks passed.",
  );
} finally {
  await browser.close();
}
