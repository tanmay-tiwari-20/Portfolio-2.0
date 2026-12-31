// Run against a test server with dummy delivery settings; Playwright intercepts every send.
// Contact base URLs, module, and Chromium executable can be set via the environment.
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const modulePath = process.env.CONTACT_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const base = process.env.CONTACT_BASE_URL || "http://localhost:3032";
const fallback = process.env.CONTACT_FALLBACK_URL;
const screenshotDir = process.env.CONTACT_SCREENSHOT_DIR;
const browser = await chromium.launch({
  ...(process.env.CONTACT_BROWSER_EXECUTABLE
    ? { executablePath: process.env.CONTACT_BROWSER_EXECUTABLE }
    : {}),
});

async function open(url, viewport, reducedMotion = "reduce") {
  const page = await browser.newPage({
    viewport,
    reducedMotion,
    locale: "en-US",
  });
  await page.addInitScript(() =>
    localStorage.setItem("portfolio:language", "en"),
  );
  await page.goto(`${url}/contact`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const page = document.querySelector("[data-preloader-page]");
    return (
      page &&
      !page.inert &&
      !document.querySelector(".site-preloader") &&
      !document.documentElement.classList.contains("portfolio-loading")
    );
  });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const draftKey = "portfolio:contact-letter:v1";

try {
  const page = await open(base, { width: 1440, height: 900 }, "no-preference");
  const sent = [];
  await page.route("**/api/contact", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill(
      sent.length === 1
        ? { status: 502, json: { code: "failed" } }
        : { status: 200, json: { ok: true } },
    );
  });
  assert.ok(
    await page.evaluate(() => {
      const hero = document
        .querySelector(".contact-hero")
        .getBoundingClientRect();
      const letter = document
        .querySelector(".letter-envelope")
        .getBoundingClientRect();
      return (
        hero.right < letter.left &&
        window.innerWidth >= document.documentElement.scrollWidth
      );
    }),
  );
  if (screenshotDir)
    await page.screenshot({
      path: path.join(screenshotDir, "contact-desktop.png"),
    });

  const name = page.getByLabel("Your name");
  const message = page.getByLabel("Your message");
  const send = page.getByRole("button", { name: "Send letter" });
  await send.click();
  await page.getByText("Enter your name.").waitFor();
  await page.waitForFunction(
    () => document.activeElement?.id === "contact-name",
  );
  assert.equal(sent.length, 0);

  await name.fill("Sam Jones");
  await page.getByLabel("Reply email").fill("sam@example.com");
  await page.getByLabel("Subject").fill("Project collaboration");
  await message.fill("Hello!\n\nI’d like to work together.");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".site-preloader").waitFor({ state: "hidden" });
  await page.waitForFunction(
    () => document.querySelector("#contact-name")?.value === "Sam Jones",
  );
  assert.equal(
    await message.inputValue(),
    "Hello!\n\nI’d like to work together.",
  );

  await page.getByRole("button", { name: "Discard draft" }).click();
  await page.getByRole("button", { name: "Keep writing" }).click();
  assert.ok(await message.inputValue());

  await send.click();
  const sendError = page.locator(".letter-form").getByRole("alert");
  await sendError.waitFor();
  assert.match(await sendError.innerText(), /Couldn’t send your letter/);
  await page.getByRole("button", { name: "Copy letter" }).waitFor();
  assert.ok(await message.inputValue());
  await send.click();
  await page.getByRole("heading", { name: "Letter sent." }).waitFor();
  await page.waitForFunction(
    () => document.activeElement?.textContent === "Letter sent.",
  );
  assert.equal(sent.length, 2);
  assert.equal(sent[0].id, sent[1].id);
  assert.equal(sent[0].website, "");
  assert.equal(
    await page.evaluate((key) => sessionStorage.getItem(key), draftKey),
    null,
  );
  if (screenshotDir) {
    await page
      .locator(".letter-seal")
      .evaluate((seal) =>
        Promise.all(
          seal.getAnimations().map((animation) => animation.finished),
        ),
      );
    await page.screenshot({
      path: path.join(screenshotDir, "contact-sent.png"),
    });
  }
  await page.getByRole("button", { name: "Write another letter" }).click();
  await page.waitForFunction(
    () => document.activeElement?.id === "contact-name",
  );
  assert.equal(await message.inputValue(), "");
  await page.close();

  const mobile = await open(fallback || base, { width: 390, height: 844 });
  assert.ok(
    await mobile.evaluate(() => {
      const rect = (selector) =>
        document.querySelector(selector).getBoundingClientRect();
      return (
        window.innerWidth >= document.documentElement.scrollWidth &&
        rect(".contact-hero").bottom < rect(".letter-envelope").top &&
        rect(".letter-envelope").bottom < rect(".contact-panel").top &&
        getComputedStyle(document.querySelector(".letter-send"))
          .transitionDuration === "0s"
      );
    }),
  );
  if (screenshotDir)
    await mobile.screenshot({
      path: path.join(screenshotDir, "contact-mobile.png"),
      fullPage: true,
    });
  if (fallback) {
    const openEmail = mobile.getByRole("link", { name: "Open email app" });
    assert.match(await openEmail.getAttribute("href"), /^mailto:/);
    await mobile
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await mobile.getByLabel("Your message").fill("A draft kept locally.");
    assert.equal(
      new URL(await openEmail.getAttribute("href")).searchParams.get("body"),
      "A draft kept locally.",
    );
    await mobile.getByRole("button", { name: "Copy letter" }).click();
    await mobile.getByText("Letter copied.", { exact: false }).waitFor();
    assert.equal(
      await mobile.evaluate(() => navigator.clipboard.readText()),
      "A draft kept locally.",
    );
    await mobile.getByLabel("Your message").fill("A long draft. ".repeat(170));
    assert.equal(new URL(await openEmail.getAttribute("href")).search, "");
    await mobile
      .getByText("Copy your letter before opening", { exact: false })
      .waitFor();
  } else {
    await mobile.getByLabel("Your message").fill("A draft kept locally.");
  }
  await mobile.getByRole("button", { name: "Discard draft" }).click();
  await mobile.getByRole("button", { name: "Discard", exact: true }).click();
  assert.equal(await mobile.getByLabel("Your message").inputValue(), "");
  assert.equal(
    await mobile.evaluate((key) => sessionStorage.getItem(key), draftKey),
    null,
  );
  console.log("Contact desktop and mobile checks passed.");
} finally {
  await browser.close();
}
