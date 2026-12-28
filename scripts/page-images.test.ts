import assert from "node:assert/strict";
import { test } from "node:test";
import projects from "@/data/projects.json";
import legacySettings from "@/data/site-settings.json";
import { DEFAULT_PORTRAIT, homeFooterDefaults, homePortrait, projectImageKey, withProjectImages } from "@/lib/page-images";
import { pageMetadata, projectMetadata } from "@/lib/seo";
import { projectSchema, settingsSchema } from "@/lib/validators/schemas";

const override = {
  url: "https://res.cloudinary.com/demo/image/upload/v1/portfolio/screenshot.jpg",
  alt: "Project image",
};
const project = projectSchema.parse(projects[0]);

test("only the original home portrait uses the fitted print", () => {
  const original = { ...DEFAULT_PORTRAIT, alt: "My portrait" };
  assert.deepEqual(homePortrait(original), { url: "/hero/portrait.webp", alt: original.alt });
  assert.equal(homePortrait(override), override);
  assert.equal(homeFooterDefaults()[0].url, DEFAULT_PORTRAIT.url);
});

test("project image overrides stay scoped to the selected placement", () => {
  const key = projectImageKey("selected", project.id);
  const images = { [key]: override };
  const [home] = withProjectImages([project], images, "selected");
  const [desk] = withProjectImages([project], images, "desk");
  const [gallery] = withProjectImages([project], images, "gallery");

  assert.equal(home.cover.url, override.url);
  assert.equal(home.cover.fit, project.cover.fit);
  assert.equal(desk.cover.url, project.cover.url);
  assert.equal(gallery.cover.url, project.cover.url);
  assert.equal(withProjectImages([project], {}, "selected")[0], project);
});

test("legacy settings load without a migration and page overrides validate Cloudinary links", () => {
  const previous = settingsSchema.parse(legacySettings[0]);
  assert.equal(previous.homeImages, undefined);
  const saved = settingsSchema.parse({
    ...previous,
    homeImages: { portrait: override },
    projectsImages: { [projectImageKey("desk", "example.v2")]: override },
  });
  assert.deepEqual(saved.homeImages?.portrait, override);
  assert.deepEqual(homeFooterDefaults()[0], DEFAULT_PORTRAIT);

  for (const url of [
    "http://res.cloudinary.com/demo/image/upload/cover.jpg",
    "https://res.cloudinary.com/demo/image/upload/",
    "https://res.cloudinary.com:444/demo/image/upload/cover.jpg",
    "https://images.unsplash.com/photo-3",
  ]) {
    assert.equal(settingsSchema.partial().safeParse({
      homeImages: { portrait: { ...override, url } },
    }).success, false);
  }
});

test("custom link previews apply to both social cards while default metadata remains available", () => {
  const home = pageMetadata("home", override);
  const contact = pageMetadata("contact");
  const detail = projectMetadata(project, override);
  assert.deepEqual(home.openGraph?.images, [{ ...override, width: undefined, height: undefined }]);
  assert.deepEqual(home.twitter?.images, home.openGraph?.images);
  assert.deepEqual(detail.openGraph?.images, home.openGraph?.images);
  assert.notDeepEqual(contact.openGraph?.images, home.openGraph?.images);
});
