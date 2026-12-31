import { mkdirSync, writeFileSync } from "node:fs";
import { createPaperPath, randomSource } from "./paper-fold-simulation";

// Rebuild the animation assets: npx tsx scripts/generate-paper-folds.ts
const resolution = 19;
const stride = resolution + 1;
const count = stride * stride;
const directory = "public/paper-folds";
mkdirSync(directory, { recursive: true });

for (const [name, aspect] of [
  ["wide", 0.55],
  ["standard", 0.75],
  ["square", 1],
  ["portrait", 1.45],
] as const) {
  const rng = randomSource(17);
  const rest = new Float32Array(count * 3);
  const uv = new Uint16Array(count * 2);
  const indices: number[] = [];
  for (let row = 0; row <= resolution; row++) {
    for (let col = 0; col <= resolution; col++) {
      const i = row * stride + col;
      const u =
        (col + (col > 0 && col < resolution ? (rng() - 0.5) * 0.72 : 0)) /
        resolution;
      const v =
        (row + (row > 0 && row < resolution ? (rng() - 0.5) * 0.72 : 0)) /
        resolution;
      uv[i * 2] = Math.round(u * 65535);
      uv[i * 2 + 1] = Math.round(v * 65535);
      rest[i * 3] = u - 0.5;
      rest[i * 3 + 1] = (v - 0.5) * aspect;
      if (col < resolution && row < resolution) {
        const b = i + 1,
          c = i + stride,
          d = c + 1;
        indices.push(
          ...(rng() > 0.5 ? [i, b, d, i, d, c] : [i, b, c, b, d, c]),
        );
      }
    }
  }

  const { samples, creased } = createPaperPath(
    rest,
    indices,
    Math.min(1, aspect),
    7,
    0.67,
    0.95,
    17,
  );
  const frames = [...samples.filter((_, i) => i % 2 === 0), creased];
  const output = Buffer.alloc(
    8 + 2 * (uv.length + indices.length + frames.length * count * 3),
  );
  [count, indices.length, frames.length, Math.round(aspect * 1000)].forEach(
    (n, i) => output.writeUInt16LE(n, i * 2),
  );
  let offset = 8;
  for (const values of [uv, indices]) {
    for (const n of values) {
      output.writeUInt16LE(n, offset);
      offset += 2;
    }
  }
  for (const frame of frames) {
    for (const n of frame) {
      output.writeInt16LE(Math.round(n * 16384), offset);
      offset += 2;
    }
  }
  writeFileSync(`${directory}/${name}.bin`, output);
}
