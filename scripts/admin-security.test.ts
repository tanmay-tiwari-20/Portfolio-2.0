import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import test from "node:test";

const testRequire = createRequire(import.meta.url);
const markerPath = testRequire.resolve("next/dist/compiled/server-only");
const marker = new Module(markerPath);
marker.exports = {};
marker.loaded = true;
testRequire.cache[markerPath] = marker;

test("bounded JSON reader blocks non-JSON, oversized payloads, and prototype pollution", async () => {
  const { readBoundedJson, isSafeRecordId, isSafeCloudinaryPublicId } =
    await import("../lib/auth/request");

  const nonJson = new Request("http://localhost/api/admin/content", {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: '{"ok":true}',
  });
  const nonJsonResult = await readBoundedJson(nonJson, 1024);
  assert.equal(nonJsonResult.ok, false);
  if (!nonJsonResult.ok) assert.equal(nonJsonResult.status, 400);

  const oversized = new Request("http://localhost/api/admin/content", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ data: "x".repeat(2048) }),
  });
  const oversizedResult = await readBoundedJson(oversized, 512);
  assert.equal(oversizedResult.ok, false);
  if (!oversizedResult.ok) assert.equal(oversizedResult.status, 413);

  const polluted = new Request("http://localhost/api/admin/content", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: '{"safe":1,"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}}}',
  });
  const pollutedResult = await readBoundedJson(polluted, 1024);
  assert.equal(pollutedResult.ok, true);
  if (pollutedResult.ok) {
    const obj = pollutedResult.data as Record<string, unknown>;
    assert.equal(obj.safe, 1);
    assert.equal(Object.hasOwn(obj, "__proto__"), false);
    assert.equal(Object.hasOwn(obj, "constructor"), false);
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
  }

  assert.equal(isSafeRecordId("proj-123"), true);
  assert.equal(isSafeRecordId(""), false);
  assert.equal(isSafeRecordId("bad\u0000id"), false);
  assert.equal(isSafeRecordId("x".repeat(161)), false);

  assert.equal(isSafeCloudinaryPublicId("portfolio/about/photo_1"), true);
  assert.equal(isSafeCloudinaryPublicId("portfolio/../secret"), false);
  assert.equal(isSafeCloudinaryPublicId("portfolio//double"), false);
  assert.equal(isSafeCloudinaryPublicId("other/photo"), false);
});

test("content schemas block javascript: XSS URLs, credentialed URLs, and non-Cloudinary about images", async () => {
  const {
    profileSchema,
    hackathonSchema,
    socialSchema,
    imageSchema,
    aboutPopOutImageSchema,
    aboutMomentSchema,
  } = await import("../lib/validators/schemas");

  const base = {
    id: "id-1",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    sortOrder: 0,
    isPublished: true,
  };

  assert.equal(
    profileSchema.safeParse({
      ...base,
      name: "Tanmay",
      role: "Dev",
      tagline: "Hi",
      bio: "Bio",
      location: "Delhi",
      email: "a@example.com",
      heroTitle: "Title",
      stats: [],
      resumeUrl: "javascript:alert(1)",
    }).success,
    false,
  );

  assert.equal(
    hackathonSchema.safeParse({
      ...base,
      name: "Hack",
      role: "Judge",
      date: "2026",
      organizer: "Org",
      description: "Desc",
      teams: 10,
      link: "javascript:alert(document.cookie)",
    }).success,
    false,
  );

  assert.equal(
    socialSchema.safeParse({
      ...base,
      label: "GitHub",
      href: "https://user:pass@github.com/test",
      handle: "test",
      icon: "github",
    }).success,
    false,
  );

  assert.equal(
    imageSchema.safeParse({
      url: "http://res.cloudinary.com/demo/image/upload/sample.jpg",
    }).success,
    false,
  );

  assert.equal(
    aboutPopOutImageSchema.safeParse({
      id: "img-1",
      url: "https://evil.example.com/tracker.png",
      alt: "Evil",
    }).success,
    false,
  );

  assert.equal(
    aboutMomentSchema.safeParse({
      id: "moment-1",
      url: "https://evil.example.com/tracker.png",
      alt: "Evil",
      title: "Title",
      caption: "Caption",
    }).success,
    false,
  );
});
