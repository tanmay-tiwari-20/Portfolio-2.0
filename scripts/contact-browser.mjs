// Playwright intercepts every send; no delivery credentials are needed.
// Contact base URLs, module, and Chromium executable can be set via the environment.
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const modulePath = process.env.CONTACT_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const base = process.env.CONTACT_BASE_URL || "http://localhost:3000";
const screenshotDir = process.env.CONTACT_SCREENSHOT_DIR;
const browser = await chromium.launch({
  ...(process.env.CONTACT_BROWSER_EXECUTABLE
    ? { executablePath: process.env.CONTACT_BROWSER_EXECUTABLE }
    : {}),
});

async function open(
  url,
  viewport,
  { reducedMotion = "no-preference", touch = false } = {},
) {
  const page = await browser.newPage({
    viewport,
    reducedMotion,
    locale: "en-US",
    hasTouch: touch,
    isMobile: touch,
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
const linkedIn = "https://www.linkedin.com/in/tanmay-tiwari20/";

async function verifyBlankLetter(page) {
  const form = page.locator(".letter-form");
  assert.equal(await form.locator("[placeholder]").count(), 0);
  assert.equal(
    await page
      .locator(".contact-layout")
      .getByText(
        /hire me|available for work|collaboration|project idea|say hello/i,
      )
      .count(),
    0,
  );
  assert.doesNotMatch(await page.title(), /collaboration|hire me/i);
  assert.doesNotMatch(
    await page.locator('meta[name="description"]').getAttribute("content"),
    /collaboration|hire me/i,
  );
  for (const name of ["Your name", "Reply email", "Subject", "Your message"]) {
    assert.equal(await form.getByLabel(name, { exact: true }).inputValue(), "");
  }
}

try {
  const page = await open(base, { width: 1440, height: 900 });
  const sent = [];
  let accept;
  const pending = new Promise((resolve) => {
    accept = resolve;
  });
  await page.route("**/api/contact", async (route) => {
    sent.push(route.request().postDataJSON());
    if (sent.length === 1)
      return route.fulfill({ status: 503, json: { code: "unavailable" } });
    if (sent.length === 2)
      return route.fulfill({
        status: 429,
        headers: { "Retry-After": "3600" },
        json: { code: "limited" },
      });
    await pending;
    await route.fulfill({ status: 200, json: { ok: true } });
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
  await verifyBlankLetter(page);
  assert.equal(
    await page.locator(".contact-social-linkedin").getAttribute("href"),
    linkedIn,
  );
  await page.locator(".letter-stamp img").evaluate((image) => image.decode());
  if (screenshotDir)
    await page.screenshot({
      path: path.join(screenshotDir, "contact-desktop.png"),
    });

  const name = page.getByLabel("Your name");
  const message = page.getByLabel("Your message");
  const send = page.getByRole("button", { name: "Send email", exact: true });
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
  assert.match(await sendError.innerText(), /Direct sending is unavailable/);
  await page.getByRole("button", { name: "Copy letter" }).waitFor();
  assert.ok(await message.inputValue());
  assert.equal(await page.locator(".letter-flight").count(), 0);
  await send.click();
  await sendError.getByText(/reached its sending limit/).waitFor();
  assert.equal(
    await message.inputValue(),
    "Hello!\n\nI’d like to work together.",
  );
  await send.click();
  try {
    await page.getByRole("button", { name: "Sending…" }).waitFor();
    assert.equal(await page.locator(".letter-flight").count(), 0);
  } finally {
    accept();
  }
  await page.getByRole("heading", { name: "Letter sent." }).waitFor();
  await page.waitForFunction(
    () => document.activeElement?.textContent === "Letter sent.",
  );
  assert.equal(sent.length, 3);
  assert.ok(sent.every(({ id }) => id === sent[0].id));
  assert.equal(sent[0].website, "");
  assert.equal(
    await page.evaluate((key) => sessionStorage.getItem(key), draftKey),
    null,
  );
  assert.equal(
    await page
      .locator(".letter-packet")
      .evaluate((packet) => getComputedStyle(packet).animationName),
    "letter-post",
  );
  if (screenshotDir) {
    await page
      .locator(".letter-flight")
      .evaluate((flight) =>
        Promise.all(
          flight
            .getAnimations({ subtree: true })
            .map((animation) => animation.finished),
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

  const mobile = await open(
    base,
    { width: 390, height: 844 },
    { reducedMotion: "reduce", touch: true },
  );
  await verifyBlankLetter(mobile);
  assert.ok(
    await mobile.evaluate(() => {
      const rect = (selector) =>
        document.querySelector(selector).getBoundingClientRect();
      return (
        matchMedia("(pointer: coarse) and (hover: none)").matches &&
        window.innerWidth >= document.documentElement.scrollWidth &&
        rect(".contact-hero").bottom < rect(".letter-envelope").top &&
        rect(".letter-envelope").bottom < rect(".contact-panel").top &&
        getComputedStyle(document.querySelector(".letter-send"))
          .transitionDuration === "0s"
      );
    }),
  );
  for (const selector of [
    ".letter-field input",
    ".letter-send",
    ".contact-copy",
    ".contact-social",
    ".contact-back",
    ".letter-secondary a",
  ]) {
    const heights = await mobile
      .locator(selector)
      .evaluateAll((items) =>
        items.map((item) => item.getBoundingClientRect().height),
      );
    assert.ok(
      heights.length > 0 && heights.every((height) => height >= 44),
      selector,
    );
  }
  if (screenshotDir)
    await mobile.screenshot({
      path: path.join(screenshotDir, "contact-mobile.png"),
      fullPage: true,
    });
  {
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
    const longDraft = "A long draft. ".repeat(170);
    await mobile.getByLabel("Your message").fill(longDraft);
    await mobile.getByRole("button", { name: "Copy letter" }).tap();
    await mobile.getByText("Letter copied.", { exact: false }).waitFor();
    assert.equal(
      await mobile.evaluate(() => navigator.clipboard.readText()),
      longDraft,
    );
    await mobile.getByLabel("Your message").fill(` ${longDraft.trim()}`);
    assert.equal(new URL(await openEmail.getAttribute("href")).search, "");
    await mobile
      .getByText("Copy your letter before opening", { exact: false })
      .waitFor();
  }
  await mobile.getByRole("button", { name: "Discard draft" }).tap();
  await mobile.getByRole("button", { name: "Discard", exact: true }).tap();
  assert.equal(await mobile.getByLabel("Your message").inputValue(), "");
  assert.equal(
    await mobile.evaluate((key) => sessionStorage.getItem(key), draftKey),
    null,
  );
  await mobile.close();

  const small = await open(
    base,
    { width: 320, height: 740 },
    { reducedMotion: "reduce", touch: true },
  );
  await small.route("**/api/contact", (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  for (const [label, value] of Object.entries({
    "Your name": "Sam Jones",
    "Reply email": "sam@example.com",
    Subject: "A letter from touch",
    "Your message":
      "Hello from a small screen.\n\nThis draft must remain easy to write.",
  })) {
    const textbox = small.getByLabel(label, { exact: true });
    await textbox.tap();
    await textbox.fill(value);
    assert.equal(
      await textbox.evaluate((control) => getComputedStyle(control).fontSize),
      "16px",
    );
  }
  await small.getByRole("button", { name: "Send email", exact: true }).tap();
  await small.getByRole("heading", { name: "Letter sent." }).waitFor();
  assert.equal(
    await small
      .locator(".letter-flight")
      .evaluate((flight) => flight.getAnimations({ subtree: true }).length),
    0,
  );
  assert.ok(
    await small.evaluate(
      () => innerWidth >= document.documentElement.scrollWidth,
    ),
  );
  console.log("Contact desktop and mobile checks passed.");
} finally {
  await browser.close();
}
