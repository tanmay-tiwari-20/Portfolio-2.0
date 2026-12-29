// Usage: node scripts/exhibition-videos-browser.mjs <base-url> <tool-modules-directory>
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const [baseURL = "http://localhost:3000", toolModules] = process.argv.slice(2);
const requireTool = createRequire(path.resolve(toolModules, "../package.json"));
const { chromium } = requireTool("playwright-core");
const metadata = JSON.parse(
  fs.readFileSync(
    new URL("../data/exhibition-videos.json", import.meta.url),
    "utf8",
  ),
);
const output = fileURLToPath(
  new URL("../artifacts/exhibition-video-verification", import.meta.url),
);
fs.mkdirSync(output, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const results = [];
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 920 },
        hasTouch: width < 500,
      });
      page.setDefaultTimeout(30000);
      await page.goto(baseURL, { waitUntil: "domcontentloaded" });
      const section = page.locator("#selected-work");
      await section.scrollIntoViewIfNeeded();
      const choices = section.locator('[role="group"] button');
      for (let i = 0; i < 4; i++) {
        await choices.nth(i).click();
        const title = await section.locator("h3").innerText();
        const label = await section.locator("time").innerText();
        await section.locator('[aria-label^="Play "]').click();
        await page.waitForFunction(
          () =>
            document.querySelector("#selected-work video")?.currentTime > 0.1,
        );
        const video = section.locator("video");
        const info = await video.evaluate((v) => ({
          src: new URL(v.currentSrc).pathname,
          duration: v.duration,
          width: v.videoWidth,
          height: v.videoHeight,
          controls: v.controls,
          playbackRate: v.playbackRate,
          error: v.error?.message ?? null,
        }));
        const slug = path.basename(info.src, ".mp4");
        assert.ok(Math.abs(info.duration - metadata[slug].duration) < 0.1);
        const seconds = Math.round(info.duration);
        assert.equal(
          label,
          `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
        );
        assert.equal(info.width, 1440);
        assert.equal(info.height, 810);
        assert.equal(info.controls, true);
        assert.equal(info.playbackRate, 1); // All demos play at natural speed.
        assert.equal(info.error, null);
        // Watch the entire file at 1x before testing seeking, not just its ending.
        await page.waitForFunction(
          () => document.querySelector("#selected-work video")?.ended,
        );
        const playback = await video.evaluate((v) => {
          const quality = v.getVideoPlaybackQuality();
          return {
            totalFrames: quality.totalVideoFrames,
            droppedFrames: quality.droppedVideoFrames,
            reachedEndAtNaturalSpeed: v.ended && v.playbackRate === 1,
          };
        });
        assert.equal(playback.reachedEndAtNaturalSpeed, true);
        if (slug === "unoverse") {
          assert.match(await video.getAttribute("aria-label"), /arenas/i);
          for (const [index, arena] of metadata.unoverse.arenas.entries()) {
            const time = info.duration - 5 + index + 0.4;
            await video.evaluate(async (v, time) => {
              v.pause();
              await new Promise((resolve) => {
                v.addEventListener("seeked", resolve, { once: true });
                v.currentTime = time;
              });
            }, time);
            await video.screenshot({
              path: path.join(
                output,
                `${width}-${arena.replaceAll(" ", "-")}.png`,
              ),
            });
          }
        }
        await video.evaluate(async (v) => {
          await new Promise((resolve) => {
            v.addEventListener("seeked", resolve, { once: true });
            v.currentTime = v.duration - 0.4;
          });
          await v.play();
        });
        await page.waitForFunction(
          () => document.querySelector("#selected-work video")?.ended,
        );
        results.push({
          viewport: width,
          title,
          label,
          ...info,
          playback,
          reachedEnd: true,
        });
        await page.keyboard.press("Escape");
        assert.equal(await video.count(), 0);
        assert.equal(
          await section
            .locator('[aria-label^="Play "]')
            .evaluate((el) => el === document.activeElement),
          true,
        );
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(
    path.join(output, "browser-results.json"),
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify(results, null, 2));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
