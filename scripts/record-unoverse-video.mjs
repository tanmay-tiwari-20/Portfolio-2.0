// Continuous Chromium recording: do not capture individual screenshots in the
// gameplay loop, since synchronous screenshots stall rendering and lose motion.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const [
  outputDirectory,
  toolModules,
  url = "http://127.0.0.1:4180/",
  onlyArena,
] = process.argv.slice(2);
assert.ok(
  outputDirectory && toolModules,
  "Supply output and tool modules directories",
);
const requireTool = createRequire(path.resolve(toolModules, "../package.json"));
const { chromium } = requireTool("playwright-core");
fs.mkdirSync(outputDirectory, { recursive: true });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function setup(page, arena) {
  page.setDefaultTimeout(30000);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const play = page.getByRole("button", { name: /let.s play/i });
  await play.waitFor();
  await wait(1700);
  await page.getByPlaceholder("Your Name").fill("Tanmay");
  await play.click();
  await wait(1800);
  for (const name of ["HOST ROOM", "CREATE ROOM"]) {
    await page.evaluate((name) => {
      const button = [...document.querySelectorAll("button")].find((el) =>
        el.innerText.trim().toUpperCase().includes(name),
      );
      if (!button) throw Error(`Missing ${name}`);
      button.click();
    }, name);
    await wait(950);
  }
  await page.getByText(arena, { exact: true }).first().click();
  await page
    .locator("button")
    .filter({ hasText: /create room/i })
    .last()
    .click();
  await page
    .locator('[aria-label="Add a bot opponent"]')
    .waitFor({ timeout: 150000 });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  for (let i = 0; i < 3; i++) {
    await page.locator('[aria-label="Add a bot opponent"]').click();
    await wait(250);
  }
  await page
    .getByRole("button", { name: /^start$/i })
    .first()
    .click();
  await page.locator("[data-card-id]").first().waitFor();
  await page
    .getByText(/Loading .*3D Table/i)
    .waitFor({ state: "hidden", timeout: 90000 });
  await wait(Number(process.env.CAPTURE_WARMUP_MS || 8000));
  await page.mouse.move(15, 400);
}

async function record(browser, arena, main, attempt = 0) {
  const name = main ? `gameplay-${attempt}` : arena.replaceAll(" ", "-");
  const size = {
    width: Number(process.env.CAPTURE_WIDTH || 1280),
    height: Number(process.env.CAPTURE_HEIGHT || 720),
  };
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: path.join(outputDirectory, "raw"),
      size,
      fps: 30,
    },
  });
  // Keep animation intact, but avoid expensive postprocessing during recording.
  await context.addInitScript(() =>
    localStorage.setItem(
      "uno-real-settings",
      JSON.stringify({
        version: 0,
        state: {
          masterVolume: 0,
          shadowQuality: "low",
          vfxQuality: "low",
          postProcessing: false,
          adaptiveQuality: false,
          performanceMode: true,
          cardAnimations: true,
          cameraMotion: true,
          reducedMotion: false,
        },
      }),
    ),
  );
  const createdAt = Date.now();
  const page = await context.newPage();
  const video = page.video();
  const actions = [];
  let result;
  try {
    await setup(page, arena);
    const readyAt = (Date.now() - createdAt) / 1000;
    await page.evaluate(() => {
      window.__captureTicks = [];
      let last = performance.now();
      const tick = (now) => {
        window.__captureTicks.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    let selectedAt = null,
      continuedAt = null,
      next = 0;
    const start = Date.now();
    while (Date.now() - start < (main ? 22000 : 6500)) {
      if (Date.now() >= next) {
        const action = await page.evaluate(() => {
          const dialog = document.querySelector(
            '[aria-labelledby="color-dialog-title"]',
          );
          const cards = [
            ...document.querySelectorAll(
              '[data-card-id][aria-disabled="false"]',
            ),
          ];
          const card =
            cards.find((el) => !/wild/i.test(el.ariaLabel)) || cards[0];
          const fallback = [
            ...document.querySelectorAll("button:not([disabled])"),
          ].find((el) =>
            /^(draw( a card| card| \+?\d+)?|pass( turn)?|keep|accept|play card|uno!)$/i.test(
              el.innerText.trim(),
            ),
          );
          const button = dialog
            ? [...dialog.querySelectorAll("button:not([disabled])")].find(
                (el) => /blue/i.test(el.innerText),
              )
            : card || fallback;
          if (!button) return null;
          const label = dialog
            ? "Choose Blue"
            : button.ariaLabel || button.innerText.trim();
          button.click();
          return label;
        });
        if (action) {
          const seconds = (Date.now() - createdAt) / 1000;
          actions.push({ seconds, action });
          console.log(name, seconds, action);
          if (action === "Choose Blue") {
            await page
              .locator('[aria-labelledby="color-dialog-title"]')
              .waitFor({ state: "hidden", timeout: 5000 });
            selectedAt = seconds;
          } else if (selectedAt !== null && /Play |Draw|Pass/i.test(action))
            continuedAt ??= seconds;
          next = Date.now() + 900;
        }
      }
      await wait(100);
    }
    const frameIntervals = await page.evaluate(() => window.__captureTicks);
    result = {
      name,
      arena,
      readyAt,
      endAt: (Date.now() - createdAt) / 1000,
      selectedAt,
      continuedAt,
      actions,
      renderFps:
        1000 /
        (frameIntervals.reduce((a, b) => a + b, 0) / frameIntervals.length),
    };
  } finally {
    await context.close();
  }
  await video.saveAs(path.join(outputDirectory, `${name}.webm`));
  fs.writeFileSync(
    path.join(outputDirectory, `${name}.json`),
    JSON.stringify(result, null, 2),
  );
  console.log("RECORDED", JSON.stringify(result));
  return result;
}

const browser = await chromium.launch({
  channel: "chrome",
  headless: process.env.CAPTURE_HEADED !== "1",
  args: [
    "--disable-background-timer-throttling",
    `--use-angle=${process.env.CAPTURE_ANGLE || "d3d11"}`,
  ],
});
try {
  if (onlyArena) {
    await record(browser, onlyArena, false);
  } else {
    const savedGame = path.join(outputDirectory, "gameplay-0.json");
    let game = fs.existsSync(savedGame)
      ? JSON.parse(fs.readFileSync(savedGame, "utf8"))
      : null;
    for (
      let attempt = 0;
      attempt < 4 && (!game || game.renderFps < 25);
      attempt++
    )
      game = await record(browser, "Classic Tavern", true, attempt);
    assert.ok(
      game.renderFps >= 25 && game.actions.length >= 2,
      "Must capture smooth, active gameplay",
    );
    const arenas = [];
    for (const arena of [
      "Space Station",
      "Amazon Jungle",
      "Frozen Glacier",
      "Cyber City",
      "Volcano Temple",
    ])
      arenas.push(await record(browser, arena, false));
    fs.writeFileSync(
      path.join(outputDirectory, "capture.json"),
      JSON.stringify({ game, arenas }, null, 2),
    );
  }
} finally {
  await browser.close();
}
