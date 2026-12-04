import assert from "node:assert/strict";
import test from "node:test";
import {
  pickSubmittedPatchFields,
  projectSchema,
  settingsSchema,
} from "../lib/validators/schemas";
import {
  DEFAULT_HOME_FOOTER_BACKGROUNDS,
  isLightHexColor,
  resolveHomeFooterBackground,
} from "../lib/home-footer";
import projects from "../data/projects.json";
import settings from "../data/site-settings.json";

test("admin project publication toggles preserve featured state and ordering", () => {
  const existing = projectSchema.parse({
    ...projects[0],
    featured: true,
    isPublished: true,
    sortOrder: 12,
  });
  const submitted = { isPublished: false };
  const patch = pickSubmittedPatchFields(
    projectSchema.partial().parse(submitted),
    submitted,
  );
  assert.deepEqual(patch, { isPublished: false });
  const updated = projectSchema.parse({ ...existing, ...patch });
  assert.equal(updated.featured, true);
  assert.equal(updated.sortOrder, 12);
  assert.deepEqual(updated.cover, existing.cover);
  assert.deepEqual(updated.gallery, existing.gallery);
  assert.equal(updated.isPublished, false);
});

test("admin project featured toggles and title edits do not publish a draft", () => {
  const existing = projectSchema.parse({
    ...projects[0],
    featured: false,
    isPublished: false,
    sortOrder: 9,
  });
  for (const submitted of [{ featured: true }, { title: "Updated title" }]) {
    const patch = pickSubmittedPatchFields(
      projectSchema.partial().parse(submitted),
      submitted,
    );
    assert.deepEqual(patch, submitted);
    const updated = projectSchema.parse({ ...existing, ...patch });
    assert.equal(updated.isPublished, false);
    assert.equal(updated.sortOrder, 9);
    assert.deepEqual(updated.cover, existing.cover);
  }
});

test("home footer slides are optional and preserve their paired text through settings patches", () => {
  const legacy = settingsSchema.parse(settings[0]);
  assert.equal(legacy.homeFooterImages, undefined);
  const images = [
    {
      url: "https://res.cloudinary.com/demo/image/upload/v1/portfolio/home-footer/first.jpg",
      alt: "First image",
      topText: "CREATIVE DEV",
      bottomText: "LET’S TALK",
    },
    { url: "https://images.unsplash.com/photo-2?w=900", alt: "Second image" },
  ];
  const apply = (existing: typeof legacy, submitted: Record<string, unknown>) =>
    settingsSchema.parse({
      ...existing,
      ...pickSubmittedPatchFields(
        settingsSchema.partial().parse(submitted),
        submitted,
      ),
    });
  const updated = apply(legacy, { homeFooterImages: images });
  assert.deepEqual(updated.homeFooterImages, images);
  assert.deepEqual(updated.aboutPopOut, legacy.aboutPopOut);
  assert.deepEqual(
    apply(updated, { title: "Updated" }).homeFooterImages,
    images,
  );
  assert.deepEqual(
    apply(updated, { homeFooterImages: images.toReversed() }).homeFooterImages,
    images.toReversed(),
  );
  assert.deepEqual(
    apply(updated, { homeFooterImages: [] }).homeFooterImages,
    [],
  );
});

test("home footer text is trimmed, permits defaults and limits row length", () => {
  const image = {
    url: "https://images.unsplash.com/photo-3?w=900",
    alt: "Portrait",
  };
  const { homeFooterImages } = settingsSchema.partial().parse({
    homeFooterImages: [{ ...image, topText: "  DESIGN  ", bottomText: " " }],
  });
  assert.deepEqual(homeFooterImages?.[0], {
    ...image,
    topText: "DESIGN",
    bottomText: "",
  });
  assert.equal(
    settingsSchema.partial().safeParse({
      homeFooterImages: [{ ...image, bottomText: "A".repeat(33) }],
    }).success,
    false,
  );
});

test("home footer images reject unsupported URLs and more than four slides", () => {
  const parse = (urls: string[]) =>
    settingsSchema.partial().safeParse({
      homeFooterImages: urls.map((url) => ({ url })),
    });
  const valid = "https://res.cloudinary.com/demo/image/upload/image.jpg";
  assert.equal(parse([valid]).success, true);
  assert.equal(parse(Array(5).fill(valid)).success, false);
  for (const url of [
    "https://example.com/image.jpg",
    "http://res.cloudinary.com/demo/image/upload/image.jpg",
    "https://res.cloudinary.com/demo/video/upload/video.mp4",
    "https://user@images.unsplash.com/photo-2",
    "invalid URL",
  ])
    assert.equal(parse([url]).success, false, url);
});

test("home footer background colors are normalized, optional, and validated", () => {
  const image = {
    url: "https://images.unsplash.com/photo-4?w=900",
    alt: "Slide",
  };
  const { homeFooterImages } = settingsSchema.partial().parse({
    homeFooterImages: [
      { ...image, backgroundColor: " #1B2A4A " },
      { ...image, backgroundColor: "#abc" },
      { ...image, backgroundColor: "   " },
      image,
    ],
  });
  assert.equal(homeFooterImages?.[0].backgroundColor, "#1b2a4a");
  assert.equal(homeFooterImages?.[1].backgroundColor, "#aabbcc");
  assert.equal(homeFooterImages?.[2].backgroundColor, "");
  assert.equal(homeFooterImages?.[3].backgroundColor, undefined);

  for (const invalid of ["red", "#12345", "#gggggg", "rgb(0,0,0)", "131d32"]) {
    assert.equal(
      settingsSchema.partial().safeParse({
        homeFooterImages: [{ ...image, backgroundColor: invalid }],
      }).success,
      false,
      invalid,
    );
  }
});

test("home footer background helper falls back to slide defaults and detects light colors", () => {
  assert.equal(
    resolveHomeFooterBackground(undefined, 0),
    DEFAULT_HOME_FOOTER_BACKGROUNDS[0],
  );
  assert.equal(
    resolveHomeFooterBackground("", 2),
    DEFAULT_HOME_FOOTER_BACKGROUNDS[2],
  );
  assert.equal(resolveHomeFooterBackground("#2A4D69", 1), "#2a4d69");
  assert.equal(resolveHomeFooterBackground("#fff", 3), "#ffffff");

  for (const darkBg of DEFAULT_HOME_FOOTER_BACKGROUNDS) {
    assert.equal(isLightHexColor(darkBg), false, darkBg);
  }
  assert.equal(isLightHexColor("#f5efed"), true);
  assert.equal(isLightHexColor("#0c0b0e"), false);
});
