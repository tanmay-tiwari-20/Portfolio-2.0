# Project demo videos

The homepage's Selected work section serves bundled recordings from
`public/exhibition/`. The Unoverse play button is labelled **Gameplay & arenas**.
Admin-provided Cloudinary demo URLs still take precedence; bundled duration
labels are not applied to unrelated custom videos.

## Pacing

- Unoverse is exactly **20 seconds**; the other three demos are **18 seconds**.
- Unoverse has **15 seconds of gameplay and five seconds of arena environments**.
  Gameplay is prioritized; there is no required wild-card chooser sequence.
- The arena montage includes Space Station, Amazon Jungle, Frozen Glacier,
  Cyber City, and Volcano Temple, with embedded name labels.
- Spools, HackShastra, and Baithak use the original 18-second files rather than
  the excessively slowed 27-second versions. No extra re-encoding is applied.

Unoverse is a continuous Chromium video capture encoded as a 30 fps H.264 MP4.
It does **not** assemble isolated screenshots or stretch them across multiple
seconds. The first 15 seconds are one uninterrupted gameplay passage at normal
speed, followed by five one-second arena takes. The capture uses the game's built-in performance settings, warms the
arena before recording, and measures animation-frame intervals. Rendering
rejects takes below 25 measured fps instead of labelling duplicated frames as
smooth video. Capture resolution is 1280 × 720; the final file is scaled to
1440 × 810 to match the existing project demos. All videos are silent.

`data/exhibition-videos.json` stores actual rendered durations.
`lib/exhibition.ts` passes those to the player, replacing the old shared `0:18`
label. Native controls, seeking, inline playback, and Escape-to-close remain.

## Reproduce

Video tools are external to the portfolio's production dependencies. Supply a
directory containing `playwright-core` and `@ffmpeg-installer/ffmpeg`; the
renderer uses the project's existing Sharp dependency. A running authorized
local Unoverse instance is required for recording.

```text
node scripts/record-unoverse-video.mjs <capture-directory> <tool-modules-directory> <unoverse-url>
node scripts/render-exhibition-videos.mjs <capture-directory> <tool-modules-directory> <original-mp4-directory>
node scripts/exhibition-videos-browser.mjs <portfolio-url> <tool-modules-directory>
```

To replace only a failed arena take, append its quoted name to the recording
command (for example, `"Volcano Temple"`). `CAPTURE_HEADED=1` and
`CAPTURE_ANGLE=gl` select the headed OpenGL capture used for the final smooth
Volcano Temple take. Replace that arena's WebM and metadata in `capture.json`
before rendering. Optional `CAPTURE_WIDTH`, `CAPTURE_HEIGHT`, and
`CAPTURE_WARMUP_MS` control recording dimensions and warmup time.

The original-MP4 directory contains `spools-original.mp4`,
`hackshastra-website-original.mp4`, and `baithak-original.mp4`. Originals remain
outside `public/` so repeated renders never progressively slow or degrade them.
The renderer validates all files before replacing local assets and writes a
verification report beside its staging files.

## Checks

- `npx tsx --test scripts/exhibition.test.ts`: verifies bundled assets, override
  behavior, the 18–20 second limit, and actual MP4 header durations against the
  manifest.
- `scripts/exhibition-videos-browser.mjs`: verifies full-length natural-speed
  playback, duration labels, seeking, reaching the end, Escape-to-close, focus restoration, and arena
  screenshots at desktop (1440px) and mobile (390px) widths.
  It also records decoded and dropped frame counts for each playback.
- FFmpeg fully decodes every rendered stream before it is used.
- `npm run build` and changed-file ESLint validate integration.

Current browser evidence is in `artifacts/exhibition-video-verification/`.
`render-results.json` preserves the source capture measurements, chosen gameplay
start, exact segment length, and final rendered durations.
