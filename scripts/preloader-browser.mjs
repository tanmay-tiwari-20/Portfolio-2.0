/** Initial-document preloader regression against a running local app.
 * PRELOADER_BASE_URL defaults to http://127.0.0.1:3000.
 * PRELOADER_PLAYWRIGHT_MODULE accepts an existing playwright-core/index.mjs.
 * PRELOADER_BROWSERS=chromium,firefox,webkit selects installed engines.
 * PRELOADER_CASE=meter,home runs the meter and homepage checks in Chromium.
 * External image bytes are fixtures; application and animation code are real.
 */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const modulePath =
  process.env.PRELOADER_PLAYWRIGHT_MODULE ||
  process.env.SPIDER_PLAYWRIGHT_MODULE;
const engines = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright-core"
);
const base = process.env.PRELOADER_BASE_URL || "http://127.0.0.1:3000";
const output = "artifacts/preloader-verification";
const selected = (
  process.env.PRELOADER_BROWSERS || "chromium,firefox,webkit"
).split(",");
const only = process.env.PRELOADER_CASE;
const chosen = new Set(only?.split(",") || []);
const wants = (...names) => !only || names.some((name) => chosen.has(name));
const report = {
  base,
  cases: [],
  errors: [],
  consoleErrors: [],
  httpErrors: [],
};
const logoSource = /logo:\s*"([^"]+)"/.exec(
  await readFile(new URL("../data/hackshastra.ts", import.meta.url), "utf8"),
)?.[1];
const fixture =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="1200" height="1200" fill="#2b1e1f"/><circle cx="600" cy="420" r="190" fill="#938783"/><path d="M170 1200c0-550 860-550 860 0" fill="#493738"/></svg>';

function instrument() {
  const data = (window.__preloaderTest = {
    documentToken: Math.random().toString(36),
    phases: [],
    spiderPhases: [],
    transitionResults: [],
    events: [],
    lockedAt: null,
    unlockedAt: null,
    seenLoader: false,
    progress: [],
    ditherReadyAt: null,
    bootstrapAt: null,
  });
  const observe = () => {
    const state = document.documentElement?.dataset.preloaderState || "none";
    if (data.phases.at(-1)?.state !== state)
      data.phases.push({ state, at: performance.now() });
    if (document.documentElement?.dataset.preloaderStartedAt)
      data.bootstrapAt = Number(
        document.documentElement.dataset.preloaderStartedAt,
      );
    const spider = document.documentElement?.dataset.spiderTransition || "idle";
    if (data.spiderPhases.at(-1)?.state !== spider)
      data.spiderPhases.push({ state: spider, at: performance.now() });
    const result = document.documentElement?.dataset.preloaderTransitionResult;
    if (result && data.transitionResults.at(-1)?.state !== result)
      data.transitionResults.push({ state: result, at: performance.now() });
    const progress = document.querySelector(
      "[data-preloader-progress]",
    )?.textContent;
    if (progress && data.progress.at(-1)?.value !== progress)
      data.progress.push({ value: progress, at: performance.now() });
    const page = document.querySelector("[data-preloader-page]");
    if (page?.inert && data.lockedAt === null)
      data.lockedAt = performance.now();
    if (
      page &&
      !page.inert &&
      data.lockedAt !== null &&
      data.unlockedAt === null
    )
      data.unlockedAt = performance.now();
    if (document.querySelector(".site-preloader")) data.seenLoader = true;
    if (
      data.ditherReadyAt === null &&
      document.querySelector('[data-hero-face] [data-dither-state="ready"]')
    )
      data.ditherReadyAt = performance.now();
  };
  new MutationObserver(observe).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
    attributeFilter: [
      "data-preloader-state",
      "data-spider-transition",
      "data-preloader-transition-result",
      "data-dither-state",
      "inert",
    ],
  });
  ["portfolio:preloader-reveal", "portfolio:preloader-complete"].forEach(
    (name) =>
      window.addEventListener(name, () =>
        data.events.push({ name, at: performance.now() }),
      ),
  );
}

function instrumentMeter() {
  const results = (window.__meterTest = { live: {}, frozen: null });
  const box = (rect) => ({
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  });
  const measure = () => {
    const digits = document.querySelector(
      ".site-preloader [data-preloader-progress]",
    );
    const value = digits?.textContent.trim();
    if ((value !== "99" && value !== "100") || results.live[value]) return;
    const label = document.querySelector("[data-preloader-meter-label]");
    const counter = document.querySelector("[data-preloader-counter]");
    const range = document.createRange();
    range.selectNodeContents(label);
    results.live[value] = {
      label: box(label.getBoundingClientRect()),
      lines: range.getClientRects().length,
      counter: box(counter.getBoundingClientRect()),
      nowrap: getComputedStyle(label).whiteSpace,
    };
  };
  const observer = new MutationObserver(measure);
  observer.observe(document, {
    characterData: true,
    childList: true,
    subtree: true,
  });

  const serialize = XMLSerializer.prototype.serializeToString;
  XMLSerializer.prototype.serializeToString = function (node) {
    const digits = node.querySelector?.("[data-preloader-progress]");
    if (digits && !results.frozen) {
      const label = node.querySelector("[data-preloader-meter-label]");
      const counter = node.querySelector("[data-preloader-counter]");
      results.frozen = {
        progress: digits.textContent.trim(),
        label: label.textContent.trim(),
        nowrap: label.style.whiteSpace,
        width: parseFloat(counter.style.width),
        numeric: counter.style.fontVariantNumeric,
      };
    }
    return serialize.call(this, node);
  };
}

async function meterCases(browser) {
  for (const [name, viewport, hasTouch, reducedMotion] of [
    ["meter-small", { width: 320, height: 568 }, true, "no-preference"],
    ["meter-desktop", { width: 1440, height: 900 }, false, "no-preference"],
    ["meter-reduced", { width: 320, height: 568 }, true, "reduce"],
  ]) {
    const test = await makePage(browser, { viewport, hasTouch, reducedMotion });
    try {
      await test.page.addInitScript(instrumentMeter);
      await test.page.goto(base, { waitUntil: "domcontentloaded" });
      const state = await complete(test.page, name);
      const meter = await test.page.evaluate(() => window.__meterTest);
      const { live, frozen } = meter;
      assert.equal(live[100]?.lines, 1, `${name}: one line at 100%`);
      assert.equal(live[100]?.nowrap, "nowrap");
      if (reducedMotion === "reduce") {
        assert.equal(frozen, null, `${name}: no texture capture`);
        assert.equal(state.transitionResult, "reduced-motion");
      } else {
        assert.equal(live[99]?.lines, 1, `${name}: one line at 99%`);
        assert.deepEqual(live[99].label, live[100].label, `${name}: stable label`);
        assert.deepEqual(
          live[99].counter,
          live[100].counter,
          `${name}: stable counter`,
        );
        assert.equal(frozen?.progress, "100");
        assert.equal(frozen?.label, "Just hanging out…");
        assert.equal(frozen?.nowrap, "nowrap");
        assert.equal(frozen?.numeric, "tabular-nums");
        assert.ok(
          Math.abs(frozen.width - live[100].counter.width) < 2,
          `${name}: matching texture width`,
        );
        assert.equal(
          state.transitionResult,
          "complete",
          `${name}: canvas handoff finishes`,
        );
      }
      assert.deepEqual(test.errors, []);
      report.cases.push({ name, meter, state });
      console.log(`${name}: meter geometry and handoff passed`);
    } finally {
      await test.close();
    }
  }
}

function centerInViewport(target) {
  return target.evaluate((node) =>
    node.scrollIntoView({ block: "center", behavior: "instant" }),
  );
}

async function touchSwipe(client, target, dx, dy) {
  const { x, y, width, height } = await target.boundingBox();
  const startX = x + (width - dx) / 2;
  const startY = y + (height - dy) / 2;
  const dispatch = (type, touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  await dispatch("touchStart", [{ x: startX, y: startY }]);
  for (let i = 1; i <= 8; i++) {
    await dispatch("touchMove", [
      { x: startX + (dx * i) / 8, y: startY + (dy * i) / 8 },
    ]);
  }
  await dispatch("touchEnd", []);
}

async function homeCases(browser) {
  const name = "home-interactions";
  const test = await makePage(browser, {
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  });
  const { page } = test;
  let showPoster;
  let showPhoto;
  const posterGate = new Promise((resolve) => {
    showPoster = resolve;
  });
  const photoGate = new Promise((resolve) => {
    showPhoto = resolve;
  });
  await page.route(
    /unoverse_landscape|(?:unoverse|spools)-poster.*\.webp/i,
    async (route) => {
      const url = route.request().url();
      if (/spools-poster.*\.webp/.test(url)) return route.abort();
      await posterGate;
      await route.fallback();
    },
  );
  let nextPhoto;
  await page.route(/\/image\/upload\/[^/]*w_\d{3,}\//, async (route) => {
    if (nextPhoto && route.request().url().endsWith(nextPhoto)) await photoGate;
    await route.fallback();
  });

  try {
    const client = await page.context().newCDPSession(page);
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await complete(page, name);
    const hero = page.locator("[data-home-hero]");
    const pin = await hero.evaluate((node) => ({
      coarse: matchMedia("(pointer: coarse)").matches,
      position: getComputedStyle(node.firstElementChild).position,
      height: node.offsetHeight / innerHeight,
    }));
    assert.equal(pin.coarse, true);
    assert.equal(pin.position, "sticky");
    assert.ok(pin.height > 2 && pin.height < 3, `touch hero: ${JSON.stringify(pin)}`);

    const work = page.locator("#selected-work");
    const selector = work.getByRole("group", { name: "Select a project" });
    const activeProject = () => selector.locator('[aria-pressed="true"]');
    const screen = work.locator('[class*="-module"][class*="__screen"]');
    const poster = screen.locator('[aria-hidden="false"]').first();
    await screen.scrollIntoViewIfNeeded();
    const unloaded = await poster.locator("img").evaluate((img) => ({
      width: img.naturalWidth,
      background: getComputedStyle(img).backgroundImage,
    }));
    assert.deepEqual(unloaded, { width: 0, background: "none" });
    assert.ok(await poster.locator("span").isVisible(), "poster title while loading");
    const project = await activeProject().innerText();
    const pageScrolled = async (target) => {
      await centerInViewport(target);
      const before = await page.evaluate(() => scrollY);
      await touchSwipe(client, target, 0, -110);
      await page.waitForFunction((start) => scrollY > start + 20, before);
    };
    await pageScrolled(screen);
    assert.equal(await activeProject().innerText(), project, "vertical swipe keeps project");
    await centerInViewport(screen);
    await touchSwipe(client, screen, -120, 0);
    assert.notEqual(await activeProject().innerText(), project);
    await poster.locator("img").waitFor({ state: "detached" });
    assert.match(await poster.innerText(), /spools/i, "title remains after poster failure");
    const button = selector.getByRole("button");
    await button.nth(1).press("Home");
    assert.equal(await button.first().getAttribute("aria-pressed"), "true");
    assert.ok(await button.first().evaluate((node) => node === document.activeElement));
    await button.first().press("End");
    assert.equal(await button.last().getAttribute("aria-pressed"), "true");
    await button.last().press("ArrowRight");
    assert.equal(await button.first().getAttribute("aria-pressed"), "true");
    showPoster();
    await poster.locator("span").waitFor({ state: "detached" });
    assert.ok(await poster.locator("img").evaluate((node) => node.naturalWidth > 0));

    const expand = work.getByRole("button", { name: "View full screen" });
    await expand.click();
    await page.waitForFunction(() => document.fullscreenElement !== null);
    await work.getByRole("button", { name: "Exit full screen" }).click();
    await page.waitForFunction(() => document.fullscreenElement === null);

    const play = work.getByRole("button", { name: /^Play .* demo:/ });
    await play.press("Enter");
    const video = screen.locator("video");
    await page.waitForFunction(() => {
      const node = document.querySelector("#selected-work video");
      return node?.controls && node.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    });
    await video.press("ArrowRight");
    assert.equal(await activeProject().innerText(), project, "video keys keep project");
    await video.press("Escape");
    await video.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label")?.startsWith("Play "));

    const timeline = page.getByRole("region", { name: "Journey by month" });
    await centerInViewport(timeline);
    await touchSwipe(client, timeline, -120, 0);
    await page.waitForFunction(
      () => document.querySelector('#journey [aria-label="Journey by month"]').scrollLeft > 10,
    );

    const gallery = page.locator("#hackathon-photo-collection");
    const print = gallery.locator("[data-hackathon-print]");
    const photo = print.locator("img");
    const surface = print.locator("button");
    const filmstrip = gallery.getByRole("group", { name: "Choose a hackathon photo" });
    nextPhoto = await filmstrip.locator("img").nth(1).evaluate((img) => img.src.split("/").at(-1));
    const frame = () => filmstrip.locator('[aria-current="true"]');
    await surface.scrollIntoViewIfNeeded();
    await print.locator('img[data-loaded="true"]').waitFor();
    await pageScrolled(surface);
    assert.match(await frame().getAttribute("aria-label"), /Frame 1:/);
    await centerInViewport(surface);
    await touchSwipe(client, surface, -110, 0);
    await filmstrip.locator('[aria-label^="Frame 2:"][aria-current="true"]').waitFor();
    assert.deepEqual(await photo.evaluate((node) => ({
      opacity: getComputedStyle(node).opacity,
      background: getComputedStyle(node).backgroundImage,
      frame: getComputedStyle(node.previousElementSibling).backgroundColor,
    })), { opacity: "0", background: "none", frame: "rgb(241, 233, 226)" });
    await centerInViewport(surface);
    await touchSwipe(client, surface, 110, 0);
    await filmstrip.locator('[aria-label^="Frame 1:"][aria-current="true"]').waitFor();
    await filmstrip.getByRole("button", { name: /^Frame 2:/ }).click();
    showPhoto();
    await print.locator('img[data-loaded="true"]').waitFor();
    await surface.press("ArrowRight");
    await filmstrip.locator('[aria-label^="Frame 3:"][aria-current="true"]').waitFor();
    assert.ok(await surface.evaluate((node) => node === document.activeElement));
    await centerInViewport(filmstrip);
    await filmstrip.evaluate((node) => node.scrollTo({ left: 0, behavior: "instant" }));
    await touchSwipe(client, filmstrip, -110, 0);
    await page.waitForFunction(() =>
      document.querySelector('#hackathon-photo-collection [data-lenis-prevent-horizontal]').scrollLeft > 10,
    );
    assert.match(await frame().getAttribute("aria-label"), /Frame 3:/);
    assert.deepEqual(test.errors, []);
    report.cases.push({ name, pin });
    console.log(`${name}: touch scroll, project and photo controls, and loading states passed`);
  } finally {
    showPoster();
    showPhoto();
    await test.close();
  }
}

async function desktopScrollCase(browser) {
  const name = "home-desktop-scroll";
  const test = await makePage(browser, { viewport: { width: 1024, height: 900 } });
  try {
    const { page } = test;
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await complete(page, name);
    await page.locator("html.lenis").waitFor();
    const timeline = page.getByRole("region", { name: "Journey by month" });
    await centerInViewport(timeline);
    assert.ok(
      await timeline.evaluate((node) => node.scrollWidth > node.clientWidth + 10),
      "desktop timeline has room to scroll",
    );
    const { x, y, width, height } = await timeline.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.wheel(180, 2);
    await page.waitForFunction(
      () => document.querySelector('#journey [aria-label="Journey by month"]').scrollLeft > 10,
    );
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 240);
    await page.waitForFunction((start) => scrollY > start + 80, before);
    assert.deepEqual(test.errors, []);
    report.cases.push({ name });
    console.log(`${name}: trackpad and wheel scroll on their intended axes`);
  } finally {
    await test.close();
  }
}

async function makePage(browser, options = {}) {
  const {
    holdHero = false,
    failHero = false,
    holdNoncritical = false,
    ...contextOptions
  } = options;
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    ...contextOptions,
  });
  page.setDefaultTimeout(25000);
  await page.addInitScript(instrument);
  const errors = [];
  const warnings = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      report.httpErrors.push({
        url: response.url(),
        status: response.status(),
      });
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      report.consoleErrors.push({ url: page.url(), message: message.text() });
      if (
        /hydrat|didn.t match|mismatch|server.rendered|Minified React error/i.test(
          message.text(),
        )
      )
        errors.push(`React console error: ${message.text()}`);
    }
    if (/\[Spider transition\]/.test(message.text())) {
      warnings.push(message.text());
      console.log(`Transition diagnostic: ${message.text()}`);
    }
  });
  let releaseHero;
  let releaseNoncritical;
  const heroGate = new Promise((resolve) => {
    releaseHero = resolve;
  });
  const noncriticalGate = new Promise((resolve) => {
    releaseNoncritical = resolve;
  });
  let heroRequests = 0;
  await page.route(
    /^https:\/\/(res\.cloudinary\.com|images\.unsplash\.com)\/|(?:%2F|\/)hero(?:%2F|\/)portrait\.webp/i,
    async (route) => {
      const hero = /(?:%2F|\/)hero(?:%2F|\/)portrait\.webp/i.test(
        route.request().url(),
      );
      if (hero) heroRequests += 1;
      if (hero && failHero) return route.abort();
      if (hero && holdHero) await heroGate;
      if (hero) return route.continue();
      if (!hero && holdNoncritical && route.request().url() !== logoSource)
        await noncriticalGate;
      try {
        await route.fulfill({
          contentType: "image/svg+xml",
          headers: { "access-control-allow-origin": "*" },
          body: fixture,
        });
      } catch {
        // Closing a test page cancels intentionally held noncritical requests.
      }
    },
  );
  return {
    page,
    errors,
    warnings,
    releaseHero,
    releaseNoncritical,
    heroRequests: () => heroRequests,
    close: async () => {
      releaseHero();
      releaseNoncritical();
      await page.close();
    },
  };
}

async function complete(page, name) {
  await page.waitForFunction(
    () => document.documentElement.dataset.preloaderComplete === "true",
  );
  await page.waitForFunction(() => !document.querySelector(".site-preloader"));
  const state = await page.evaluate(() => ({
    ...window.__preloaderTest,
    loading: document.documentElement.classList.contains("portfolio-loading"),
    inert: document.querySelector("[data-preloader-page]")?.inert,
    busy: document
      .querySelector("[data-preloader-page]")
      ?.getAttribute("aria-busy"),
    overflow: document.documentElement.scrollWidth > innerWidth,
    scrollLock: getComputedStyle(document.documentElement).overflowY,
    spiderCovered: !document.querySelector(".spider-transition")?.hidden,
    spiderInert: document.querySelector("[data-transition-page]")?.inert,
    transitionResult:
      document.documentElement.dataset.preloaderTransitionResult,
    hidden: document.hidden,
    visibilityState: document.visibilityState,
  }));
  assert.equal(state.loading, false, `${name}: loading class released`);
  assert.equal(state.inert, false, `${name}: own inert released`);
  assert.equal(state.busy, null, `${name}: busy released`);
  assert.notEqual(state.scrollLock, "hidden", `${name}: scroll lock released`);
  assert.equal(state.overflow, false, `${name}: no horizontal overflow`);
  assert.equal(state.spiderCovered, false, `${name}: Spidey cover released`);
  assert.equal(state.spiderInert, false, `${name}: route surface unlocked`);
  assert.equal(
    state.events.filter(
      (event) => event.name === "portfolio:preloader-complete",
    ).length,
    1,
    `${name}: one completion event; ${JSON.stringify({ phases: state.phases, spider: state.spiderPhases, events: state.events })}`,
  );
  return state;
}

function assertSmoothProgress(state, name) {
  const counts = state.progress
    .map(({ value }) => Number.parseInt(value, 10))
    .filter(Number.isFinite);
  assert.ok(counts.length > 1, `${name}: central percentage visibly updates`);
  assert.equal(counts.at(-1), 100, `${name}: percentage finishes at100`);
  assert.ok(
    counts.every(
      (value, index) =>
        value >= 0 &&
        value <= 100 &&
        (index === 0 ||
          (value >= counts[index - 1] && value - counts[index - 1] <= 4)),
    ),
    `${name}: percentage stays monotonic with at most four points of catch-up after delayed callbacks`,
  );
}

async function verifyDither(page, name, screenshot = false) {
  const selector = '[data-hero-face] [data-dither-state="ready"] canvas';
  // No pointer, synthetic lifecycle event or scroll may wake the first frame.
  await page.waitForFunction(() =>
    document.querySelector(
      '[data-hero-face] [data-dither-state="ready"] canvas',
    ),
  );
  const ready = await page.evaluate(() => ({
    at: window.__preloaderTest.ditherReadyAt,
    // A fallback can release the cover without the usual reveal event.
    revealAt: window.__preloaderTest.events.find(
      ({ name }) =>
        name === "portfolio:preloader-reveal" ||
        name === "portfolio:preloader-complete",
    ).at,
  }));
  assert.ok(
    ready.at >= ready.revealAt,
    `${name}: first dither frame waits for the preloader reveal`,
  );
  await page.waitForTimeout(1300);
  const sample = () => {
    const canvas = document.querySelector(
      '[data-hero-face] [data-dither-state="ready"] canvas',
    );
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 48;
    sampleCanvas.height = 48;
    const context = sampleCanvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(canvas, 0, 0, 48, 48);
    return {
      visibility: getComputedStyle(canvas).visibility,
      width: canvas.width,
      height: canvas.height,
      pixels: [...context.getImageData(0, 0, 48, 48).data],
    };
  };
  const before = await page.evaluate(sample);
  assert.equal(
    before.visibility,
    "visible",
    `${name}: dither canvas is visible before any interaction`,
  );
  assert.ok(
    before.width > 1 && before.height > 1,
    `${name}: dither canvas has real dimensions`,
  );
  assert.ok(
    before.pixels.some((value, index) => index % 4 === 3 && value > 0),
    `${name}: first frame contains image pixels`,
  );
  const bounds = await page.locator(selector).boundingBox();
  await page.mouse.move(
    bounds.x + bounds.width * 0.5,
    bounds.y + bounds.height * 0.68,
  );
  await page.waitForTimeout(500);
  const after = await page.evaluate(sample);
  assert.ok(
    after.pixels.some((value, index) => value !== before.pixels[index]),
    `${name}: pointer interaction changes rendered portrait pixels`,
  );
  if (screenshot)
    await page
      .locator("[data-hero-face]")
      .screenshot({ path: `${output}/portrait-dither-hover.png` });
  report.cases.push({
    name: `${name}-dither`,
    firstFrameAfterReveal: true,
    responsiveToPointer: true,
    size: [before.width, before.height],
  });
}

async function screenshotCase(browser, name, viewport) {
  const test = await makePage(browser, { viewport, holdHero: true });
  try {
    await test.page.goto(base, { waitUntil: "domcontentloaded" });
    await test.page.waitForFunction(
      () => document.querySelector("[data-preloader-page]")?.inert,
    );
    // Let the designed entrance settle while a real critical request is held.
    await test.page.waitForTimeout(700);
    const geometry = await test.page.evaluate(() => {
      const layer = document.querySelector(".site-preloader");
      const bounds = (element) => {
        const rect = element.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        };
      };
      return {
        state: document.documentElement.dataset.preloaderState,
        layer: bounds(layer),
        title: bounds(
          layer.querySelector(
            "[data-preloader-tagline], [data-preloader-progress]",
          ),
        ),
        details: [...layer.querySelectorAll("[data-preloader-detail]")].map(
          bounds,
        ),
        paragraphs: [...layer.querySelectorAll("p")]
          .filter((element) => getComputedStyle(element).display !== "none")
          .map(bounds),
        overflow: document.documentElement.scrollWidth > innerWidth,
        heroComplete: document.querySelector("[data-hero-face] img")?.complete,
        logoSources: [
          ...layer.querySelectorAll("[data-preloader-detail] img"),
        ].map((image) => image.getAttribute("src")),
        headers: layer.querySelectorAll("header, footer").length,
      };
    });
    assert.equal(
      geometry.state,
      "preparing",
      `${name}: delayed hero must keep cover present`,
    );
    assert.equal(
      geometry.heroComplete,
      false,
      `${name}: hero fixture is actually delayed`,
    );
    assert.equal(
      geometry.overflow,
      false,
      `${name}: no overflow while covered`,
    );
    assert.ok(
      geometry.logoSources.includes("/icon.svg"),
      `${name}: existing personal logo reused`,
    );
    assert.equal(geometry.headers, 0, `${name}: no preloader header or footer`);
    assert.ok(
      geometry.logoSources.includes(logoSource),
      `${name}: existing HackShastra logo reused`,
    );
    for (const [index, bounds] of [
      ...geometry.paragraphs,
      ...geometry.details,
    ].entries()) {
      assert.ok(
        bounds.x >= -1 && bounds.right <= viewport.width + 1,
        `${name}: paragraph ${index} fits width`,
      );
      assert.ok(
        bounds.y >= -1 && bounds.bottom <= viewport.height + 1,
        `${name}: paragraph ${index} fits height`,
      );
    }
    if (name !== "webkit")
      await test.page.screenshot({ path: `${output}/${name}-intro.png` });
    test.releaseHero();
    if (name === "desktop") {
      await test.page.waitForFunction(
        () => document.documentElement.dataset.spiderTransition === "pulling",
      );
      await test.page.screenshot({ path: `${output}/${name}-spidey.png` });
    }
    const state = await complete(test.page, name);
    if (name === "webkit")
      report.cases.push({
        name: "webkit-completion-diagnostic",
        state,
        geometry,
      });
    assertSmoothProgress(state, name);
    if (name === "desktop") {
      assert.ok(
        state.spiderPhases.some(({ state }) => state === "swinging"),
        "initial intro uses real Spidey swing",
      );
      assert.ok(
        state.spiderPhases.some(({ state }) => state === "pulling"),
        "initial intro uses real cloth pull",
      );
      assert.equal(
        new URL(test.page.url()).pathname,
        "/",
        "intro handoff must not navigate",
      );
    }
    await test.page.waitForTimeout(900);
    if (name !== "webkit")
      await test.page.screenshot({ path: `${output}/${name}-hero.png` });
    assert.deepEqual(test.errors, [], `${name}: no page errors`);
    assert.ok(
      test.heroRequests() > 0,
      `${name}: a critical image request was intercepted`,
    );
    report.cases.push({
      name,
      viewport,
      geometry,
      state,
      ...(name === "webkit"
        ? {
            screenshot:
              "Skipped because Playwright's all-font readiness wait timed out; DOM geometry and lifecycle verified separately.",
          }
        : {}),
    });
    console.log(`${name}: responsive intro and reveal passed`);
  } finally {
    await test.close();
  }
}

async function verifyTricks(button, target) {
  const tricks = new Set();
  for (let i = 0; i < 3; i++) {
    // Target the visible center so Playwright cannot scroll the sticky hero.
    const { x, y, width, height } = await button.boundingBox();
    await button.page().mouse.click(x + width / 2, y + height / 2);
    tricks.add(
      await button.locator(target).evaluate(async (element) => {
        const move = element.getAnimations().find((a) => a.animationName);
        await move.finished;
        return move.animationName;
      }),
    );
  }
  assert.equal(tricks.size, 3);
  return [...tricks];
}

async function verifyCopy(page, bubble, shot) {
  // Never touch the system clipboard. Deny the second write to test recovery.
  await page.evaluate(() => {
    const writes = (window.__preloaderTest.writes = []);
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(email) {
          if (writes.push(email) > 1) throw new Error("Clipboard denied");
        },
      },
    });
  });
  const color = () =>
    bubble.evaluate(async (button) => {
      await Promise.all(
        button
          .getAnimations()
          .filter((a) => a.transitionProperty === "background-color")
          .map((a) => a.finished),
      );
      return getComputedStyle(button).backgroundColor;
    });
  const initial = await color();
  const email = page.locator('[data-hero-greeting] a[href^="mailto:"]');
  for (const succeeds of [true, false]) {
    for (let i = 0; i < 6; i++) await bubble.press("Enter");
    assert.match(await bubble.getAttribute("aria-label"), /copy my email/i);
    await bubble.click();
    await email.waitFor();
    const writes = await page.evaluate(() => window.__preloaderTest.writes);
    assert.equal(writes.length, succeeds ? 1 : 2);
    assert.equal(await email.getAttribute("href"), `mailto:${writes.at(-1)}`);
    assert.equal(
      await bubble.getAttribute("data-copied"),
      succeeds ? "true" : null,
    );
    assert.equal((await color()) !== initial, succeeds);
    if (succeeds) await shot("copied");
    await bubble.press("Enter");
    assert.equal(await color(), initial);
  }
}

async function sampleFog(page, screens) {
  await page.evaluate((y) => window.scrollTo(0, y * innerHeight), screens);
  // Allow the scrub to settle before reading back the canvas once.
  await page.waitForTimeout(350);
  return page.evaluate(() => {
    const fog = document.querySelector("[data-hero-fog]");
    const scene = document.querySelector("[data-hero-scene]");
    const story = document.querySelector("[data-intro-story]");
    const { width, height } = fog;
    const { data } = fog.getContext("2d").getImageData(0, 0, width, height);
    const alpha = (x) => data[4 * (Math.floor(height / 2) * width + x) + 3];
    return {
      pinned: [fog, scene, story].every(
        (el) => Math.abs(el.getBoundingClientRect().top) < 1,
      ),
      hero: getComputedStyle(scene).visibility === "visible",
      intro: getComputedStyle(story).visibility === "visible",
      fullCover:
        getComputedStyle(fog).visibility === "visible" &&
        data.every((byte, i) => i % 4 !== 3 || byte === 255),
      edges: Math.min(alpha(0), alpha(width - 1)),
      center: alpha(Math.floor(width / 2)),
      firstLine: story.querySelector("[data-bio-line]").getBoundingClientRect()
        .top,
    };
  });
}

async function verifyStory(page, shot, suffix = "") {
  await page.waitForFunction(() => {
    if (document.documentElement.classList.contains("lenis-smooth"))
      return false;
    const cards = [...document.querySelectorAll("[data-hero-scatter]")];
    return (
      cards.filter((card) => {
        const { x, y, width, height } = card.getBoundingClientRect();
        return (
          getComputedStyle(card).opacity === "1" &&
          card.contains(
            document.elementFromPoint(x + width / 2, y + height / 2),
          )
        );
      }).length >= 2
    );
  });
  await shot(`reveal${suffix}`);
  const gathering = await sampleFog(page, 1.68);
  assert.ok(gathering.hero && !gathering.intro && gathering.pinned);
  assert.ok(gathering.edges > 220 && gathering.center < 20);
  await shot(`fog-in${suffix}`);
  const before = await sampleFog(page, 2.23);
  const after = await sampleFog(page, 2.34);
  assert.ok(before.fullCover && before.pinned && before.hero && !before.intro);
  assert.ok(after.fullCover && after.pinned && !after.hero && after.intro);
  const clearing = await sampleFog(page, 2.72);
  assert.ok(clearing.intro && !clearing.hero && clearing.pinned);
  assert.ok(clearing.center < clearing.edges);
  await shot(`fog-out${suffix}`);
  const intro = page.locator("#intro");
  await intro.evaluate((section) => section.scrollIntoView());
  await page.waitForFunction(() => {
    const lines = [...document.querySelectorAll("#intro [data-bio-line]")];
    return (
      getComputedStyle(document.querySelector("[data-hero-fog]")).visibility ===
        "hidden" &&
      [...document.querySelectorAll("#intro a")].every(
        (badge) => getComputedStyle(badge).opacity === "1",
      ) &&
      lines.length > 1 &&
      lines.every((line) => {
        const rect = line.getBoundingClientRect();
        return (
          getComputedStyle(line).opacity === "1" &&
          rect.bottom > 0 &&
          rect.top < innerHeight
        );
      })
    );
  });
  const firstLine = await intro
    .locator("[data-bio-line]")
    .first()
    .boundingBox();
  assert.ok(Math.abs(firstLine.y - clearing.firstLine) < 1);
  const bio = await intro.innerText();
  for (const word of [
    /HackShastra/i,
    /DevNDez/i,
    /judg/i,
    /mentor/i,
    /projects/i,
  ]) {
    assert.match(bio, word);
  }
  const logos = intro.locator("a img");
  assert.equal(await logos.count(), 2);
  await logos.evaluateAll((images) =>
    Promise.all(images.map((img) => img.decode())),
  );
  await shot(`intro${suffix}`);
}

async function lifecycleCases(browser) {
  if (wants("hero")) {
    const test = await makePage(browser);
    const { page } = test;
    try {
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await complete(page, "hero");
      await verifyDither(page, "hero");
      const hat = page.getByRole("button", { name: "Tip the hat" });
      const glasses = page.getByRole("button", {
        name: "Play with the glasses",
      });
      const bubble = page.locator("[data-hero-greeting] button");
      const greeting = await bubble.innerText();
      const tricks = await verifyTricks(hat, "img");
      const restingY = (await glasses.boundingBox()).y;
      await glasses.hover();
      await page.waitForFunction(
        (y) =>
          document
            .querySelector("[data-hero-glasses] button")
            .getBoundingClientRect().top <
          y - 1,
        restingY,
      );
      const glassesTricks = await verifyTricks(glasses, "span");
      await page.mouse.move(1, 1);
      const shot = (name) =>
        page.screenshot({ path: `${output}/hero-${name}.png` });
      await verifyCopy(page, bubble, shot);
      await page.mouse.move(1, 1);
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
        [320, 568],
        [768, 1024],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction((w) => innerWidth === w, width);
        const note = await page.locator("[data-hero-note]").boundingBox();
        if (width <= 820)
          assert.ok(Math.abs(note.x + note.width / 2 - width / 2) < 3);
        assert.ok(note.y + note.height < height);
        const bounds = await bubble.boundingBox();
        assert.ok(bounds.x + bounds.width <= width);
        await shot(width);
        if (width === 320) {
          await bubble.press("Enter");
          assert.notEqual(await bubble.innerText(), greeting);
          await shot("reply");
          await bubble.press("Space");
          await bubble.press("Enter");
          assert.ok((await bubble.locator("img").boundingBox()).x < width);
        }
      }
      await bubble.click();
      assert.notEqual(await bubble.innerText(), greeting);
      await page.mouse.wheel(0, 400);
      await page.waitForFunction(
        () =>
          scrollY > 395 &&
          document.querySelector("[data-hero-hat]").getBoundingClientRect()
            .top < 120,
      );
      await shot("lifting");
      const top = async (layer) =>
        (await page.locator(`[data-hero-${layer}]`).boundingBox()).y;
      assert.ok((await top("hat")) < (await top("face")));
      assert.ok((await top("glasses")) < (await top("face")) + 110);
      await page.mouse.wheel(0, 490);
      await page.locator("[data-hero-next]").waitFor({ state: "visible" });
      await page.waitForFunction(
        () =>
          scrollY > 885 &&
          getComputedStyle(document.querySelector("[data-hero-next]"))
            .opacity === "1",
      );
      assert.equal(await hat.isVisible(), false);
      await verifyStory(page, shot);
      await page.mouse.wheel(0, -3000);
      await page.waitForFunction(
        () =>
          scrollY === 0 &&
          getComputedStyle(document.querySelector("[data-hero-greeting]"))
            .opacity === "1",
      );
      await hat.waitFor({ state: "visible" });
      assert.ok((await top("glasses")) > (await top("face")) + 110);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.mouse.wheel(0, Math.round(844 * 1.25));
      await page.waitForFunction(
        () =>
          scrollY >= 1050 &&
          getComputedStyle(document.querySelector("[data-hero-next]"))
            .opacity === "1",
      );
      await verifyStory(page, shot, "-phone");
      assert.deepEqual(test.errors, []);
      report.cases.push({ name: "hero", tricks, glassesTricks });
      console.log(
        "Hero passed at five widths, including hat, glasses, email, pointer, project cards, pinned fog, bio and reversible scroll.",
      );
    } finally {
      await test.close();
    }
  }

  for (const kind of [
    "fast",
    "failed-image",
    "stalled-image",
    "noncritical-image",
    "delayed-hydration",
  ]) {
    if (!wants("lifecycle", kind)) continue;
    const test = await makePage(browser, {
      failHero: kind === "failed-image",
      holdHero: kind === "stalled-image",
      holdNoncritical: kind === "noncritical-image",
      ...(kind === "noncritical-image" ? { reducedMotion: "reduce" } : {}),
    });
    try {
      if (kind === "delayed-hydration") {
        const scripts = Promise.withResolvers();
        await test.page.route(
          /\/_next\/static\/.*\.js(?:\?|$)/,
          async (route) => {
            await scripts.promise;
            await route.continue();
          },
        );
        try {
          await test.page.goto(base, { waitUntil: "commit" });
          await test.page.waitForFunction(
            () =>
              document.querySelector("[data-preloader-progress]")
                ?.textContent === "99",
            null,
            { timeout: 5000 },
          );
          assert.equal(
            await test.page
              .locator("html")
              .getAttribute("data-preloader-controller-ready"),
            null,
            `${kind}: counter reaches 99 before hydration`,
          );
        } finally {
          scripts.resolve();
        }
      } else {
        await test.page.goto(base, { waitUntil: "domcontentloaded" });
      }
      const state = await complete(test.page, kind);
      if (kind !== "noncritical-image") assertSmoothProgress(state, kind);
      report.cases.push({
        name: `${kind}-phase-diagnostic`,
        state,
        warnings: test.warnings,
      });
      if (kind !== "noncritical-image")
        assert.ok(
          state.spiderPhases.some(({ state }) => state === "pulling"),
          `${kind}: actual Spidey cloth handoff required; ${JSON.stringify(state.spiderPhases)}`,
        );
      if (kind !== "noncritical-image")
        assert.equal(
          state.transitionResult,
          "complete",
          `${kind}: complete Spidey handoff without fallback`,
        );
      const completion = state.events.find(
        (event) => event.name === "portfolio:preloader-complete",
      ).at;
      const duration = completion - state.lockedAt;
      assert.ok(
        duration < 13000,
        `${kind}: bounded duration including existing Spidey flight, received ${duration}ms`,
      );
      const coveredAt = state.events.find(
        (event) => event.name === "portfolio:preloader-reveal",
      )?.at;
      if (kind === "stalled-image") {
        assert.ok(
          coveredAt - state.lockedAt >= 2400,
          `${kind}: critical deadline really exercised`,
        );
        assert.equal(
          await test.page
            .locator("[data-hero-face] img")
            .evaluate((image) => image.complete),
          false,
        );
      }
      if (kind === "noncritical-image")
        assert.ok(
          duration < 1600,
          `${kind}: nonessential images cannot hold intro`,
        );
      assert.deepEqual(test.errors, [], `${kind}: no page errors`);
      report.cases.push({ name: kind, duration, state });
      console.log(`${kind}: ${Math.round(duration)}ms, locks cleared`);
    } finally {
      await test.close();
    }
  }

  if (wants("lifecycle", "motion")) {
    const reduced = await makePage(browser, {
      reducedMotion: "reduce",
      holdHero: true,
    });
    try {
      await reduced.page.goto(base, { waitUntil: "domcontentloaded" });
      await reduced.page.waitForFunction(
        () => document.querySelector("[data-preloader-page]")?.inert,
      );
      const motion = await reduced.page.evaluate(
        () =>
          [...document.querySelectorAll(".site-preloader *")].filter(
            (element) => getComputedStyle(element).animationName !== "none",
          ).length,
      );
      assert.equal(motion, 0, "reduced motion: no decorative CSS animation");
      await reduced.page.screenshot({ path: `${output}/reduced-intro.png` });
      reduced.releaseHero();
      const state = await complete(reduced.page, "reduced-motion");
      report.cases.push({ name: "reduced-motion", state });
      assert.deepEqual(reduced.errors, []);
      console.log("reduced motion: static composition and short fade passed");
    } finally {
      await reduced.close();
    }

    const toggled = await makePage(browser, { holdHero: true });
    try {
      await toggled.page.goto(base, { waitUntil: "domcontentloaded" });
      await toggled.page.waitForFunction(
        () => document.querySelector("[data-preloader-page]")?.inert,
      );
      await toggled.page.emulateMedia({ reducedMotion: "reduce" });
      report.cases.push({
        name: "motion-preference-change",
        state: await complete(toggled.page, "motion-preference-change"),
      });
      console.log("motion preference change: released without getting stuck");
    } finally {
      await toggled.close();
    }
  }

  if (wants("lifecycle", "nojs")) {
    const nojs = await makePage(browser, { javaScriptEnabled: false });
    try {
      await nojs.page.goto(base, { waitUntil: "domcontentloaded" });
      assert.equal(
        await nojs.page.locator(".site-preloader").isVisible(),
        false,
      );
      assert.equal(
        await nojs.page.locator("[data-home-hero] h1").isVisible(),
        true,
      );
      assert.equal(
        await nojs.page.locator("[data-preloader-page]").getAttribute("inert"),
        null,
      );
      await nojs.page.screenshot({ path: `${output}/no-javascript.png` });
      report.cases.push({ name: "no-javascript", visible: true });
      console.log(
        "no JavaScript: server-rendered portfolio remains accessible",
      );
    } finally {
      await nojs.close();
    }
  }

  if (wants("lifecycle", "admin")) {
    for (const path of ["/secret-admin", "/secret-admin/login"]) {
      const test = await makePage(browser);
      try {
        await test.page.goto(`${base}${path}`, {
          waitUntil: "domcontentloaded",
        });
        await test.page.waitForTimeout(300);
        assert.equal(await test.page.locator(".site-preloader").count(), 0);
        assert.equal(
          await test.page.evaluate(() =>
            document.documentElement.classList.contains("portfolio-loading"),
          ),
          false,
        );
        report.cases.push({ name: `admin-excluded:${path}` });
        console.log(`${path}: no preloader`);
      } finally {
        await test.close();
      }
    }
  }

  if (wants("lifecycle", "navigation")) {
    const navigation = await makePage(browser);
    try {
      await navigation.page.goto(base, { waitUntil: "domcontentloaded" });
      const initial = await complete(navigation.page, "navigation-initial");
      await navigation.page.locator(".header-contact-link").click();
      await navigation.page.waitForURL((url) => url.pathname === "/contact");
      await navigation.page.waitForFunction(
        () =>
          !document.documentElement.classList.contains(
            "portfolio-transitioning",
          ),
      );
      await navigation.page.goBack();
      await navigation.page.waitForURL((url) => url.pathname === "/");
      await navigation.page.waitForFunction(
        () =>
          !document.documentElement.classList.contains(
            "portfolio-transitioning",
          ),
      );
      await navigation.page.goForward();
      await navigation.page.waitForURL((url) => url.pathname === "/contact");
      await navigation.page.waitForFunction(
        () =>
          !document.documentElement.classList.contains(
            "portfolio-transitioning",
          ),
      );
      const after = await navigation.page.evaluate(
        () => window.__preloaderTest,
      );
      assert.equal(
        after.documentToken,
        initial.documentToken,
        "internal navigation remains same document",
      );
      assert.equal(
        after.events.filter(
          (event) => event.name === "portfolio:preloader-complete",
        ).length,
        1,
        "navigation/back never replay intro",
      );
      assert.equal(await navigation.page.locator(".site-preloader").count(), 0);
      assert.deepEqual(navigation.errors, [], "navigation has no page errors");
      report.cases.push({ name: "navigation-back", state: after });
      console.log(
        "normal navigation and Back: no repeated intro or document reload",
      );
    } finally {
      await navigation.close();
    }
  }

  if (wants("repeat", "timing")) {
    let test;
    const repeats = chosen.has("timing") && !chosen.has("repeat") ? 1 : 5;
    try {
      for (let index = 0; index < repeats; index += 1) {
        if (index < 3) {
          await test?.close();
          test = await makePage(browser);
          await test.page.goto(base, { waitUntil: "domcontentloaded" });
        } else {
          await test.page.reload({ waitUntil: "domcontentloaded" });
        }
        const name = `repeat-${index + 1}-${index < 3 ? "fresh-context" : "reload"}`;
        const state = await complete(test.page, name);
        assertSmoothProgress(state, name);
        assert.ok(
          state.spiderPhases.some(({ state }) => state === "swinging"),
          `${name}: actual Spidey swing required`,
        );
        assert.ok(
          state.spiderPhases.some(({ state }) => state === "pulling"),
          `${name}: actual cloth pull required`,
        );
        assert.equal(
          state.transitionResult,
          "complete",
          `${name}: no transition fallback`,
        );
        await verifyDither(test.page, name, index === repeats - 1);
        assert.deepEqual(test.errors, [], `${name}: no page errors`);
        const countingMs =
          state.progress.find(({ value }) => Number.parseInt(value, 10) === 100)
            .at - state.bootstrapAt;
        report.cases.push({ name, state, countingMs, warnings: test.warnings });
        console.log(
          `${name}: full Spidey handoff passed; counting ${Math.round(countingMs)}ms`,
        );
      }
    } finally {
      await test?.close();
    }
  }
}

await mkdir(output, { recursive: true });
try {
  for (const engineName of selected) {
    let browser;
    try {
      browser = await engines[engineName].launch({
        headless: true,
        timeout: 30000,
      });
      if (engineName === "chromium") {
        if (wants("meter")) await meterCases(browser);
        if (wants("home")) {
          await homeCases(browser);
          await desktopScrollCase(browser);
        }
        for (const [name, width, height] of [
          ["desktop", 1440, 900],
          ["phone", 390, 844],
          ["small-phone", 320, 568],
          ["tablet", 768, 1024],
          ["landscape", 844, 390],
          ["large", 2560, 1440],
        ])
          if (wants("responsive", name))
            await screenshotCase(browser, name, { width, height });
        await lifecycleCases(browser);
      } else {
        if (wants("responsive", engineName))
          await screenshotCase(browser, engineName, {
            width: 1440,
            height: 900,
          });
      }
    } finally {
      await browser?.close();
    }
  }
} catch (error) {
  report.errors.push(error.stack || String(error));
  throw error;
} finally {
  await writeFile(
    `${output}/report${only ? `-${only}-${selected.join("-")}` : ""}.json`,
    JSON.stringify(report, null, 2),
  );
}
