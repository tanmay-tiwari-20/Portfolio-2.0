import assert from "node:assert/strict";
import test from "node:test";
import sourceEvents from "../data/community-events.json";
import { hackshastraEvents } from "../data/hackshastra";
import { resolveHackShastraEvents } from "../lib/hackshastra-content";
import {
  homeStoryCaption,
  resolveHackShastraImages,
} from "../lib/hackshastra-images";
import { eventSchema, type CommunityEvent } from "../lib/validators/schemas";

const seed = sourceEvents.map((event) => eventSchema.parse(event));
const firstHackathon = seed.find((event) => event.id === "event-01")!;
const grandHack = seed.find((event) => event.title === "Grand Hack IPEC")!;
const orientation = seed.find((event) => event.title.startsWith("HI-O:"))!;

test("home captions follow confirmed assets without changing shared badges or naming replacements", () => {
  const { storyPhotos, boardMoments } = resolveHackShastraImages();
  const [first, second] = storyPhotos;
  const replacement = { ...first, url: boardMoments[0].url };
  const configured = resolveHackShastraImages({
    storyPhotos: [
      replacement,
      { ...second, url: first.url },
      { ...first, url: second.url },
    ],
  });
  assert.deepEqual(configured.storyPhotos.map(homeStoryCaption), [
    first.label,
    "SnowHackIPEC · Ghaziabad",
    "HackShastra 1.0 · Gurugram",
  ]);
  assert.equal(
    homeStoryCaption({ ...replacement, label: "Campus meetup" }),
    "Campus meetup",
  );
  assert.equal(
    homeStoryCaption({ ...replacement, label: homeStoryCaption(first) }),
    "HackShastra community",
  );
  assert.equal(
    homeStoryCaption({ ...second, label: homeStoryCaption(first) }),
    "HackShastra 1.0 · Gurugram",
  );
  assert.equal(
    homeStoryCaption({ ...replacement, label: "" }),
    "HackShastra community",
  );
  assert.equal(first.label, "BUILT TOGETHER");
  assert.equal(second.label, "MILESTONES, TOGETHER");
});

function newEvent(overrides: Partial<CommunityEvent> = {}): CommunityEvent {
  return {
    id: "new-event",
    title: "Student workshop",
    date: "01-01-2027",
    venue: "IPEC, Ghaziabad",
    description: "A description written by the organiser.",
    attendees: 0,
    status: "upcoming",
    isPublished: true,
    sortOrder: 0,
    createdAt: "2026-11-05",
    updatedAt: "2026-11-05",
    ...overrides,
  };
}

test("archive keeps every published record and orders dates independently of admin sort order", () => {
  const before = JSON.stringify(seed);
  const records = [...seed].reverse().map((record) => ({
    ...record,
    sortOrder: 0,
  }));
  const archive = resolveHackShastraEvents([
    ...records,
    newEvent({ id: "hidden", isPublished: false, date: "01-01-2024" }),
  ]);
  assert.deepEqual(
    archive.map((event) => event.title),
    [
      "HackShastra Pre-Meetup",
      "HackShastra 1.0",
      "HI-O: HackShastra IPEC Orientation",
      "SnowHackIPEC",
      "TEXPO'26",
      "ShubhShastra AI Hackathon",
      "Grand Hack IPEC",
    ],
  );
  assert.equal(
    JSON.stringify(seed),
    before,
    "input data must remain unchanged",
  );
  assert.deepEqual(resolveHackShastraEvents([]), []);
});

test("the first hackathon includes the finale date and both roles without losing live fields", () => {
  const [event] = resolveHackShastraEvents([firstHackathon]);
  const research = hackshastraEvents.find(
    (item) => item.href === firstHackathon.link,
  )!;
  assert.equal(event.id, firstHackathon.id);
  assert.equal(event.title, firstHackathon.title);
  assert.equal(event.location, firstHackathon.venue);
  assert.equal(event.image, firstHackathon.image?.url);
  assert.equal(event.imageAlt, firstHackathon.image?.alt);
  assert.equal(event.href, firstHackathon.link);
  assert.equal(event.description, research.description);
  assert.equal(event.date, "20 September 2025");
  assert.equal(event.role, "Organizer and Mentor");
  assert.equal(event.category, "Hackathon");
});

test("HI-O receives source-backed orientation metadata without replacing saved edits", () => {
  const [event] = resolveHackShastraEvents([orientation]);
  assert.equal(event.id, orientation.id);
  assert.equal(event.category, "Campus orientation");
  assert.equal(event.role, "Organizer");
  assert.equal(event.date, "30 October 2025");
  assert.equal(event.href, "https://luma.com/6vc2jiem");
  assert.equal(event.image, orientation.image?.url);
  assert.equal(event.imageAlt, orientation.image?.alt);

  const [edited] = resolveHackShastraEvents([
    {
      ...orientation,
      title: "An updated orientation title",
      date: "31-10-2025",
      venue: "An updated campus venue",
      description: "A description revised in the event editor.",
    },
  ]);
  assert.equal(edited.title, "An updated orientation title");
  assert.equal(edited.date, "31 October 2025");
  assert.equal(edited.location, "An updated campus venue");
  assert.equal(
    edited.description,
    "A description revised in the event editor.",
  );

  const [repurposed] = resolveHackShastraEvents([
    { ...orientation, link: "https://example.com/another-event" },
  ]);
  assert.equal(repurposed.category, undefined);
  assert.equal(repurposed.role, orientation.role);
  assert.equal(repurposed.description, orientation.description);
});

test("saved title, venue, date, description and artwork edits override original defaults", () => {
  const image =
    "https://res.cloudinary.com/example/image/upload/v1/new-poster.webp";
  const edited = {
    ...grandHack,
    title: "Grand Hack — updated title",
    venue: "A revised venue",
    date: "31-12-2026",
    description: "Updated details from the organiser.",
    image: { url: image, alt: "Updated poster" },
  };
  const [event] = resolveHackShastraEvents([edited]);
  assert.equal(event.title, edited.title);
  assert.equal(event.location, edited.venue);
  assert.equal(event.date, "31 December 2026");
  assert.equal(event.description, edited.description);
  assert.equal(event.image, image);
  assert.equal(event.imageAlt, "Updated poster");
  assert.equal(event.href, edited.link);
  assert.equal(event.role, "Organizer");
});

test("description and date enhancements are guarded independently", () => {
  const research = hackshastraEvents.find(
    (item) => item.href === grandHack.link,
  )!;
  const [editedCopy, editedDate] = [
    resolveHackShastraEvents([{ ...grandHack, description: "New copy" }])[0],
    resolveHackShastraEvents([{ ...grandHack, date: "01-10-2026" }])[0],
  ];
  assert.equal(editedCopy.description, "New copy");
  assert.equal(editedCopy.date, research.date);
  assert.equal(editedDate.description, research.description);
  assert.equal(editedDate.date, "1 October 2026");
});

test("a changed or removed event URL cannot retain research claims from the old event", () => {
  for (const link of ["https://example.com/replacement", undefined, ""]) {
    const [event] = resolveHackShastraEvents([{ ...grandHack, role: undefined, link }]);
    assert.equal(event.role, "Community event");
    assert.equal(event.category, undefined);
    assert.equal(event.description, grandHack.description);
    assert.equal(event.date, "26 September 2026");
    assert.equal(event.href, link ?? "");
  }
});

test("new records cannot inherit a partnership from a venue or a reused research link", () => {
  const records = [
    newEvent({ id: "custom-venue", venue: "Subharti University, Meerut" }),
    newEvent({ id: "copied-link", link: grandHack.link }),
  ];
  const archive = resolveHackShastraEvents(records);
  archive.forEach((event, index) => {
    assert.equal(event.role, "Community event");
    assert.equal(event.category, undefined);
    assert.equal(event.description, records[index].description);
    assert.equal(event.date, "1 January 2027");
  });
  assert.equal(archive[0].image, "");
  assert.equal(archive[0].href, "");
});

test("image alt text follows the saved artwork and never inherits a previous poster caption", () => {
  const replacementUrl =
    "https://res.cloudinary.com/example/image/upload/v2/replacement.jpg";
  const [replacement] = resolveHackShastraEvents([
    {
      ...firstHackathon,
      image: {
        url: replacementUrl,
        alt: "Participants presenting their project",
      },
    },
  ]);
  assert.equal(replacement.image, replacementUrl);
  assert.equal(replacement.imageAlt, "Participants presenting their project");

  const [blankAlt] = resolveHackShastraEvents([
    { ...firstHackathon, image: { url: replacementUrl, alt: "" } },
  ]);
  assert.equal(blankAlt.imageAlt, "");

  const [removed] = resolveHackShastraEvents([
    { ...firstHackathon, image: undefined },
  ]);
  assert.equal(removed.image, "");
  assert.equal(removed.imageAlt, undefined);
});

test("unsafe image and navigation URLs are omitted rather than rendered", () => {
  const unsafeImages = [
    "javascript:alert(1)",
    "http://res.cloudinary.com/example/image/upload/poster.png",
    "https://res.cloudinary.com.evil.test/example/image/upload/poster.png",
    "https://person:secret@res.cloudinary.com/example/image/upload/poster.png",
    "https://res.cloudinary.com/example/raw/upload/document.html",
    "https://example.com/poster.png",
  ];
  for (const url of unsafeImages) {
    const [event] = resolveHackShastraEvents([
      newEvent({ image: { url, alt: "Submitted poster" } }),
    ]);
    assert.equal(event.image, "", url);
  }
  for (const link of [
    "javascript:alert(1)",
    "data:text/html,unsafe",
    "http://example.com/event",
    "//example.com/event",
    "https://person:secret@example.com/event",
  ]) {
    const [event] = resolveHackShastraEvents([newEvent({ link })]);
    assert.equal(event.href, "", link);
  }
});

test("strict UTC calendar parsing preserves leap days and rejects calendar rollover", () => {
  const dates = [
    "31-02-2026",
    "01-01-2027",
    "31-12-2026",
    "29-02-2024",
    "29-02-2025",
    "Spring 2027",
  ];
  const archive = resolveHackShastraEvents(
    dates.map((date, index) => newEvent({ id: `date-${index}`, date })),
  );
  assert.deepEqual(
    archive.map((event) => event.date),
    [
      "29 February 2024",
      "31 December 2026",
      "1 January 2027",
      "31-02-2026",
      "29-02-2025",
      "Spring 2027",
    ],
  );
});

test("equal dates retain order and duplicate imports cannot collide with accordion IDs", () => {
  const records = [
    newEvent({ id: "duplicate", title: "First" }),
    newEvent({ id: "duplicate", title: "Second" }),
    newEvent({ id: "duplicate--2", title: "Third" }),
  ];
  const archive = resolveHackShastraEvents(records);
  assert.deepEqual(
    archive.map((event) => event.title),
    ["First", "Second", "Third"],
  );
  assert.equal(new Set(archive.map((event) => event.id)).size, 3);
  assert.equal(archive[0].id, "duplicate");
  assert.equal(archive[2].id, "duplicate--2");
});
