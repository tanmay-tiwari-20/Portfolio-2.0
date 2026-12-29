// Usage: node scripts/render-exhibition-videos.mjs <continuous-captures> <tool-modules> <original-mp4-directory>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const [captureDirectory, toolModules, originalsDirectory] =
  process.argv.slice(2);
assert.ok(
  captureDirectory && toolModules && originalsDirectory,
  "Supply captures, tool modules, and original MP4 directories",
);
const requireTool = createRequire(path.resolve(toolModules, "../package.json"));
const ffmpeg = requireTool("@ffmpeg-installer/ffmpeg").path;
const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "public/exhibition");
const staging = path.join(captureDirectory, "rendered");
fs.mkdirSync(staging, { recursive: true });
const encode = [
  "-an",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-r",
  "30",
  "-threads",
  "3",
  "-preset",
  "fast",
  "-crf",
  "19",
  "-movflags",
  "+faststart",
];
function run(args) {
  execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    stdio: "inherit",
  });
}
function duration(file) {
  try {
    execFileSync(ffmpeg, ["-i", file], { stdio: "pipe" });
  } catch (error) {
    const match = error.stderr
      .toString()
      .match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
    if (match) return +match[1] * 3600 + +match[2] * 60 + +match[3];
    throw error;
  }
  throw Error(`No duration for ${file}`);
}
const concatFile = (file) =>
  `file '${file.replaceAll("\\", "/").replaceAll("'", "'\\''")}'`;
const { game, arenas } = JSON.parse(
  fs.readFileSync(path.join(captureDirectory, "capture.json"), "utf8"),
);
assert.ok(game.actions.length >= 2, "Capture must show active gameplay");
assert.equal(
  arenas.length,
  5,
  "The montage must contain five one-second arenas",
);
assert.ok(
  game.renderFps >= 25,
  "Re-record gameplay if the actual renderer cannot sustain 25 fps",
);

// Choose one active, uninterrupted 15-second passage at natural speed. The
// chooser is handled if needed during recording, but is not a showcase goal.
const candidates = game.actions.map((action) =>
  Math.max(game.readyAt, Math.min(action.seconds - 1, game.endAt - 15)),
);
const activity = (start) =>
  game.actions.filter(
    (action) =>
      action.seconds >= start &&
      action.seconds < start + 15 &&
      /^Play /i.test(action.action) &&
      !/Wild/i.test(action.action),
  ).length;
const gameplayStart = candidates.reduce(
  (best, start) => (activity(start) > activity(best) ? start : best),
  candidates[0],
);
const segments = [];
for (const [index, [start, length]] of [[gameplayStart, 15]].entries()) {
  const segment = path.join(staging, `gameplay-${index}.mp4`);
  run([
    "-ss",
    String(start),
    "-i",
    path.join(captureDirectory, `${game.name}.webm`),
    "-t",
    String(length),
    "-vf",
    "scale=1440:810:flags=lanczos,fps=30,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.1",
    ...encode,
    segment,
  ]);
  segments.push(segment);
}

for (const [index, arena] of arenas.entries()) {
  assert.ok(arena.renderFps >= 25, `${arena.arena} needs a smoother capture`);
  const label = path.join(staging, `label-${index}.png`);
  await sharp(
    Buffer.from(
      `<svg width="1440" height="810"><rect x="28" y="574" width="310" height="46" rx="12" fill="#101017" fill-opacity=".86"/><text x="46" y="604" font-family="Arial,sans-serif" font-size="22" fill="white">${arena.arena}</text></svg>`,
    ),
  )
    .png()
    .toFile(label);
  const segment = path.join(staging, `arena-${index}.mp4`);
  run([
    "-ss",
    String(arena.readyAt + 2),
    "-i",
    path.join(captureDirectory, `${arena.name}.webm`),
    "-i",
    label,
    "-filter_complex",
    "[0:v]scale=1440:810:flags=lanczos,fps=30,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.1[base];[base][1:v]overlay=0:0:format=auto[v]",
    "-map",
    "[v]",
    "-t",
    "1",
    ...encode,
    segment,
  ]);
  segments.push(segment);
}
const joined = path.join(staging, "segments.txt");
fs.writeFileSync(joined, segments.map(concatFile).join("\n"));
run([
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  joined,
  "-t",
  "20",
  ...encode,
  path.join(staging, "unoverse.mp4"),
]);
const manifest = {};
for (const slug of ["unoverse", "spools", "hackshastra-website", "baithak"]) {
  const rendered = path.join(staging, `${slug}.mp4`);
  if (slug !== "unoverse")
    fs.copyFileSync(
      path.join(originalsDirectory, `${slug}-original.mp4`),
      rendered,
    );
  run(["-i", rendered, "-f", "null", "-"]);
  const seconds = duration(rendered);
  assert.ok(
    Math.abs(seconds - (slug === "unoverse" ? 20 : 18)) < 0.05,
    `${slug} must be ${slug === "unoverse" ? 20 : 18} seconds`,
  );
  manifest[slug] = { duration: seconds };
}
manifest.unoverse.arenas = arenas.map((arena) => arena.arena);
manifest.unoverse.arenaShowcaseSeconds = 5;
manifest.unoverse.fps = 30;
// Validate every file before publishing any replacement into the local site.
for (const slug of Object.keys(manifest))
  fs.copyFileSync(
    path.join(staging, `${slug}.mp4`),
    path.join(output, `${slug}.mp4`),
  );
fs.writeFileSync(
  path.join(root, "data/exhibition-videos.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(staging, "verification.json"),
  JSON.stringify(
    {
      game,
      arenas,
      gameplayStart,
      gameplayLength: 15,
      videos: manifest,
    },
    null,
    2,
  ),
);
console.log(JSON.stringify(manifest, null, 2));
