import assert from "node:assert/strict";
import test from "node:test";
import experiences from "../data/experiences.json";
import events from "../data/community-events.json";
import hackathons from "../data/hackathons.json";
import { homeJourney } from "../lib/home-journey";
import { eventSchema, hackathonSchema } from "../lib/validators/schemas";

const { destinations, now } = homeJourney(
  experiences,
  events.map((item) => eventSchema.parse(item)),
  hackathons.map((item) => hackathonSchema.parse(item)),
  new Date("2026-12-01T00:00:00Z"),
);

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

test("NexHack organizers, links and dates remain independent", () => {
  const [first, second] = destinations.filter((item) => /nexhack/i.test(item.title));
  assert.equal(first.organizer, "Geeta University");
  assert.equal(first.start, 2025 * 12 + 10);
  assert.equal(second.organizer, "NexVerse IITM");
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
