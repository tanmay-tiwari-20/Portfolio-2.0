import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import experiences from "../data/experiences.json";
import events from "../data/community-events.json";
import hackathons from "../data/hackathons.json";
import catalog from "../data/projects.json";
import { homeJourney } from "../lib/home-journey";
import { eventSchema, hackathonSchema, projectSchema } from "../lib/validators/schemas";

const projects = catalog.map((item) => projectSchema.parse(item));
const hackathonRecords = hackathons.map((item) => hackathonSchema.parse(item));
const today = new Date("2026-12-01T00:00:00Z");

const { destinations, now } = homeJourney(
  experiences,
  events.map((item) => eventSchema.parse(item)),
  hackathonRecords,
  { today },
);

test("only published portfolio projects appear, ordered by their first GitHub commits", () => {
  const draft = { ...projects[0], id: "draft", slug: "draft", isPublished: false };
  const published = projects.map((item) => ({ ...item, githubUrl: "" }));
  const result = homeJourney([], [], [], { today, projects: [...published, draft] });
  const stops = result.destinations.filter((item) => item.lane === "Projects");
  assert.deepEqual(stops.map(({ link, date }) => [link?.href, date]), [
    ["/projects/apple-iphone-15-pro-website", "August 2024"],
    ["/projects/3d-shirt-showcaser", "September 2024"],
    ["/projects/spools", "September 2024"],
    ["/projects/hackshastra-website", "November 2024"],
    ["/projects/baithak", "February 2025"],
    ["/projects/resumify", "July 2025"],
    ["/projects/unoverse", "June 2026"],
  ]);
  assert.equal(new Set(stops.map((item) => item.start)).size, 6);
  assert.equal(stops[1].start, stops[2].start);
  assert.ok(stops.every((item) => item.start !== undefined && item.start === item.end));
});

test("an unpublished project disappears and unknown start months stay unspecified", () => {
  const unknown = { ...projects[0], githubUrl: undefined, slug: "future-project" };
  const result = homeJourney([], [], [], { projects: [unknown, { ...projects[1], isPublished: false }] });
  const stops = result.destinations.filter((item) => item.lane === "Projects");
  assert.equal(stops.length, 1);
  assert.equal(stops[0].date, unknown.year);
  assert.equal(stops[0].start, undefined);
});

test("concurrent work shares one start and only ongoing work extends to today", () => {
  const jobs = destinations.filter((item) => item.lane === "Experience");
  assert.equal(jobs.find((item) => item.title === "DevNDez")?.end, 2025 * 12 + 8);
  assert.equal(jobs.find((item) => item.title === "HackShastra")?.end, now);
  assert.ok(jobs.every((item) => item.start === 2024 * 12 + 10));
});

test("community date ranges use the opening month and preserve public date precision", () => {
  assert.equal(destinations.find((item) => item.title === "SnowHackIPEC")?.start, 2026 * 12);
  assert.equal(destinations.find((item) => item.title === "ShubhShastra AI Hackathon")?.start, 2026 * 12 + 2);
  assert.equal(destinations.find((item) => item.title === "HackShastra 1.0")?.date, "20 September 2025");
});

test("all 22 spreadsheet events appear once with their roles alongside TEXPO and both jobs", () => {
  const byRole = {
    Organizer: ["HackShastra Pre-Meetup", "HI-O: HackShastra IPEC Orientation", "SnowHackIPEC", "Grand Hack IPEC"],
    "Organizer and Mentor": ["HackShastra 1.0", "ShubhShastra AI Hackathon"],
    Judge: ["VIBECODE </>", "CodePunk v2.0", "CodeSprint 2026", "PromptWars x TCU"],
    Mentor: ["Hack Quanta", "NexHack", "hackCBS 8.0", "Ctrl+Alt+Vibe", "Hack4Delhi", "Digital CyberHunt CTF", "NERDZ ’26 Hackathon", "AM Hacks 2.0", "SRM Builds 7.0", "Matrix 3.0", "CODE 1", "NexHack 2.0"],
  };
  for (const [role, expected] of Object.entries(byRole)) {
    assert.deepEqual(destinations.filter((item) => item.role === role).map((item) => item.title), expected);
  }
  assert.equal(destinations.length, 25);
  assert.equal(new Set(destinations.map((item) => item.id)).size, 25);
  assert.ok(destinations.some((item) => item.title === "TEXPO'26"));
  assert.ok(destinations.every((item) => item.start !== undefined));
});

test("each mentoring and judging milestone has a distinct local icon", () => {
  const stops = destinations.filter(({ lane }) => lane === "Mentoring" || lane === "Judging");
  assert.equal(stops.length, 16);
  assert.equal(new Set(stops.map(({ image }) => image)).size, stops.length);
  for (const { image, title } of stops) {
    assert.ok(image, title);
    assert.match(image, /^\/journey\/hackathons\/[a-z0-9-]+\.webp$/);
    assert.ok(statSync(join("public", image)).isFile(), title);
  }
});

test("unknown and reassigned records do not inherit researched artwork", () => {
  const original = hackathonRecords[0];
  const { destinations } = homeJourney([], [], [
    { ...original, id: "new" },
    { ...original, name: "A different event" },
  ]);
  assert.deepEqual(destinations.map(({ image }) => image), [undefined, undefined]);
});

test("a Cloudinary icon overrides the built-in artwork until cleared", () => {
  const icon = "https://res.cloudinary.com/demo/image/upload/event.webp";
  const original = hackathonRecords.find(({ name }) => name === "Hack4Delhi");
  const imageFor = (iconUrl: string) => homeJourney([], [], [
    hackathonSchema.parse({ ...original, iconUrl }),
  ]).destinations[0].image;
  assert.equal(imageFor(icon), icon);
  assert.equal(imageFor(""), "/journey/hackathons/hack4delhi.webp");
  assert.throws(() => imageFor("https://example.com/event.webp"));
});

test("unpublished records are excluded from every lane", () => {
  const result = homeJourney(
    experiences.map((item) => ({ ...item, isPublished: false })),
    events.map((item) => eventSchema.parse({ ...item, isPublished: false })),
    hackathonRecords.map((item) => ({ ...item, isPublished: false })),
    { projects: projects.map((item) => ({ ...item, isPublished: false })) },
  );
  assert.deepEqual(result.destinations, []);
});

test("NexHack organizers, artwork, links and dates remain independent", () => {
  const [first, second] = destinations.filter((item) => /nexhack/i.test(item.title));
  assert.equal(first.organizer, "Geeta University");
  assert.equal(first.image, "/journey/hackathons/nexhack-gu.webp");
  assert.equal(first.start, 2025 * 12 + 10);
  assert.equal(second.organizer, "NexVerse IITM");
  assert.equal(second.image, "/journey/hackathons/nexhack-2.webp");
  assert.equal(second.year, 2026);
  assert.equal(second.start, 2026 * 12 + 8);
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.link?.href, second.link?.href);
});

test("all April destinations survive grouping by month and lane", () => {
  const april = destinations.filter((item) => item.start === 2026 * 12 + 3);
  assert.deepEqual(april.map((item) => item.lane).sort(), ["Judging", "Mentoring", "Mentoring"]);
  assert.equal(new Set(april.map((item) => item.id)).size, 3);
});
