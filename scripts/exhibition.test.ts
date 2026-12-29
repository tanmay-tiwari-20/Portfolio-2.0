import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import projects from "../data/projects.json";
import { exhibitionItem } from "../lib/exhibition";
import { projectSchema } from "../lib/validators/schemas";
import { formatVideoDuration } from "../lib/video-duration";

test("featured projects have bundled posters and previews", () => {
  for (const record of projects.filter((p) => p.featured)) {
    const item = exhibitionItem(projectSchema.parse(record));
    assert.ok(existsSync(`public${item.cover.url}`));
    assert.ok(existsSync(`public${item.video}`));
  }
});

test("Cloudinary overrides and clearing the field preserve the project cover", () => {
  const demoUrl =
    "https://res.cloudinary.com/demo/video/upload/q_auto/v12/example.mp4";
  const record = { ...projects[0], cover: projects[1].cover, demoUrl };
  const custom = exhibitionItem(projectSchema.parse(record));
  assert.equal(custom.video, demoUrl);
  assert.equal(custom.duration, undefined);
  assert.equal(custom.cover.url, record.cover.url);
  const cleared = projectSchema.parse({ ...record, demoUrl: "" });
  assert.equal(exhibitionItem(cleared).video, `/exhibition/${record.slug}.mp4`);
  assert.equal(
    exhibitionItem({ ...cleared, slug: "new-project" }).video,
    undefined,
  );
  for (const invalid of [
    demoUrl.replace("video", "image"),
    demoUrl.replace(".com", ".com.example.org"),
    "javascript:alert(1)",
  ]) {
    assert.equal(
      projectSchema.safeParse({ ...record, demoUrl: invalid }).success,
      false,
    );
  }
});

test("bundled demo durations come from rendered metadata, not a fixed label", () => {
  for (const record of projects.filter((project) => project.featured)) {
    const item = exhibitionItem(projectSchema.parse(record));
    assert.ok(item.duration && item.duration >= 18 && item.duration <= 20);
    assert.equal(item.duration, record.slug === "unoverse" ? 20 : 18);
    const file = readFileSync(`public${item.video}`);
    // Read the MP4 movie header directly so a stale manifest fails without
    // requiring ffprobe or a browser in the normal unit-test environment.
    let duration: number | undefined;
    for (let offset = 0; offset + 8 <= file.length;) {
      const size = file.readUInt32BE(offset);
      if (size < 8) break;
      if (file.toString("ascii", offset + 4, offset + 8) === "moov") {
        for (let child = offset + 8; child + 8 <= offset + size;) {
          const childSize = file.readUInt32BE(child);
          if (childSize < 8) break;
          if (file.toString("ascii", child + 4, child + 8) === "mvhd") {
            const version = file[child + 8];
            const scale = file.readUInt32BE(child + (version === 1 ? 28 : 20));
            const ticks =
              version === 1
                ? Number(file.readBigUInt64BE(child + 32))
                : file.readUInt32BE(child + 24);
            duration = ticks / scale;
            break;
          }
          child += childSize;
        }
        break;
      }
      offset += size;
    }
    assert.ok(duration, `${record.slug} must have a valid MP4 duration`);
    assert.ok(
      Math.abs(item.duration - duration) < 0.1,
      `${record.slug} label must match its actual recording`,
    );
    assert.match(formatVideoDuration(item.duration), /^\d+:\d{2}$/);
  }
  assert.equal(formatVideoDuration(27), "0:27");
  assert.equal(formatVideoDuration(31.96), "0:32");
  assert.equal(formatVideoDuration(60), "1:00");
  assert.equal(formatVideoDuration(NaN), "0:00");
  assert.equal(formatVideoDuration(-1), "0:00");
});
