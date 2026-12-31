import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadPaperMesh } from "../components/home-paper-renderer";
import { cloudinaryLoader } from "../lib/cloudinary/urls";

test("a print can request JPEG without changing thumbnail delivery or the saved crop", () => {
  const src =
    "https://res.cloudinary.com/demo/image/upload/c_crop,w_1500/v3/print.jpg";
  assert.equal(
    cloudinaryLoader({ src, width: 750, format: "jpg" }),
    "https://res.cloudinary.com/demo/image/upload/c_crop,w_1500/f_jpg,q_auto,c_limit,w_750/v3/print.jpg",
  );
  assert.match(
    cloudinaryLoader({ src, width: 64 }),
    /f_auto,q_auto,c_limit,w_64/,
  );
});

test("a missing or truncated fold asset can be retried", async (t) => {
  const { signal } = new AbortController();
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 404 }),
  );
  await assert.rejects(loadPaperMesh(0.56, signal), /unavailable/);
  fetch.mock.mockImplementation(async () => new Response(new Uint8Array(8)));
  await assert.rejects(loadPaperMesh(0.56, signal), /Invalid paper mesh/);
});

for (const [name, ratio] of [
  ["wide", 0.55],
  ["standard", 0.75],
  ["square", 1],
  ["portrait", 1.45],
] as const) {
  test(`${name} starts as one flat print and folds without changing topology`, async (t) => {
    const { signal } = new AbortController();
    const fetch = t.mock.method(globalThis, "fetch", async (url: string) => {
      assert.equal(url, `/paper-folds/${name}.bin`);
      return new Response(await readFile(`public${url}`));
    });
    const mesh = await loadPaperMesh(ratio, signal);
    assert.equal(mesh.aspect, ratio);
    const { poses, triangles, uv, frames } = mesh;
    const vertices = uv.length / 2;
    const stride = vertices * 3;
    assert.equal(poses.length, frames * stride);
    assert.equal(mesh.poseBytes, stride * poses.BYTES_PER_ELEMENT);
    assert.equal(triangles.length % 3, 0);
    assert.ok(triangles.every((i) => i < vertices));
    assert.equal(new Set(triangles).size, vertices);

    let foldedWidth = 0,
      depth = 0;
    for (let i = 0; i < vertices; i++) {
      const u = uv[2 * i] / 65535 - 0.5;
      const v = uv[2 * i + 1] / 65535 - 0.5;
      assert.ok(Math.abs(poses[3 * i] / 16384 - u) < 0.0001);
      assert.ok(Math.abs(poses[3 * i + 1] / 16384 - v * ratio) < 0.0001);
      assert.equal(poses[3 * i + 2], 0);
      // The last pose stores the residual creases for the release.
      const folded = (frames - 2) * stride + 3 * i;
      foldedWidth = Math.max(foldedWidth, Math.abs(poses[folded] / 16384));
      depth = Math.max(depth, Math.abs(poses[folded + 2] / 16384));
    }
    assert.ok(foldedWidth < 0.36 && depth > 0.05);
    assert.equal(await loadPaperMesh(ratio, signal), mesh);
    assert.equal(fetch.mock.callCount(), 1);
  });
}
