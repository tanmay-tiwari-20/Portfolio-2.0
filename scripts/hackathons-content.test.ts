import assert from "node:assert/strict";
import test from "node:test";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HackathonsArchive from "../components/hackathons/hackathons-archive";
import HackathonsJournal from "../components/hackathons/hackathons-journal";
import { resolveHackathonMoments } from "../lib/hackathon-moments";
import sourceEvents from "../data/hackathons.json";
import {
  getHackathonContext,
  getHackathonSource,
  hackathonDisplayDate,
  newestHackathons,
  safeHackathonLink,
} from "../lib/hackathons-content";
import { hackathonSchema, type Hackathon } from "../lib/validators/schemas";

const events = sourceEvents.map((event) => hackathonSchema.parse(event));
const nexhack = events.find((event) => event.id === "xgMMRuZ_ZHn-VH5kj-xbk")!;
const matrix = events.find((event) => event.name === "Matrix 3.0")!;
const render = (items: Hackathon[]) =>
  renderToStaticMarkup(createElement(HackathonsArchive, { events: items }));

test("event links accept ordinary HTTPS and reject executable, insecure or credential-bearing URLs", () => {
  assert.equal(
    safeHackathonLink("https://example.org/event?edition=2#about"),
    "https://example.org/event?edition=2#about",
  );
  assert.equal(
    safeHackathonLink(" https://example.org/event "),
    "https://example.org/event",
  );
  for (const value of [
    undefined,
    "",
    " ",
    "javascript:alert(1)",
    "data:text/html,test",
    "http://example.org",
    "//example.org",
    "/event",
    "https://person:secret@example.org",
    "https://person@example.org",
    "https://",
  ]) {
    assert.equal(safeHackathonLink(value), undefined, String(value));
  }
});

test("mentoring dates retain the confirmed day or range and respect later edits", () => {
  const before = JSON.stringify(events);
  assert.equal(hackathonDisplayDate(nexhack), "5 September 2026");
  assert.equal(hackathonDisplayDate(matrix), "6–7 April 2026");
  assert.equal(hackathonDisplayDate({ ...matrix, date: "  " }), undefined);
  assert.equal(
    hackathonDisplayDate({ ...nexhack, date: "September 2026" }),
    "September 2026",
  );
  assert.equal(JSON.stringify(events), before);
});

test("research guards do not transfer a known date correction or location to another event identity", () => {
  for (const edit of [
    { id: "new-record" },
    { name: "Nexhack 3.0" },
    { organizer: "Another university" },
    { role: "Judge" as const },
  ]) {
    const changed = { ...nexhack, ...edit };
    assert.equal(hackathonDisplayDate(changed), nexhack.date);
    assert.equal(getHackathonContext(changed), undefined);
  }
  assert.equal(
    getHackathonContext({ ...matrix, date: "April 2027" }),
    undefined,
  );
  assert.equal(
    getHackathonContext(events.find((event) => event.name === "CODE 1")!)
      ?.location,
    "Dr. Akhilesh Das Gupta Institute of Professional Studies, New Delhi",
  );
});

test("official context enriches matching records without upgrading their roles or supplying exact dates", () => {
  const before = JSON.stringify(events);
  assert.deepEqual(getHackathonContext(matrix), {
    location: "IITM Janakpuri, New Delhi",
    officialUrl: "https://matrix-3.devfolio.co/",
  });
  for (const event of events) {
    const context = getHackathonContext(event);
    assert.ok(context?.location, event.name);
    if (context.officialUrl)
      assert.equal(safeHackathonLink(context.officialUrl), context.officialUrl);
  }
  assert.equal(JSON.stringify(events), before);
});

test("online mentoring keeps the saved post when there is no official event page", () => {
  const event = events.find((entry) => entry.name === "AM Hacks 2.0")!;
  const html = render([event]);
  assert.ok(html.includes("Online · IGDTUW, New Delhi"));
  assert.ok(html.includes(event.link!));
  assert.ok(!html.includes("Official event"));
});

test("NexHack points to the mentor lineup and respects saved source edits and removals", () => {
  assert.deepEqual(getHackathonSource(nexhack), {
    href: "https://www.nexverse-iitm.com/mentors",
    label: "Mentor lineup",
  });
  assert.equal(getHackathonSource(matrix)?.href, matrix.link);
  assert.equal(
    getHackathonSource({ ...nexhack, link: "https://example.org/new-recap" })
      ?.href,
    "https://example.org/new-recap",
  );
  assert.equal(
    getHackathonSource({ ...nexhack, name: "Renamed event" })?.href,
    nexhack.link,
  );
  assert.equal(getHackathonSource({ ...nexhack, link: "" }), undefined);
  assert.equal(
    getHackathonSource({ ...matrix, link: "javascript:alert(1)" }),
    undefined,
  );
});

test("sort uses the end of date ranges and preserves editorial order for unknown labels", () => {
  const labels = [
    "TBC",
    "6 February 2026",
    "1 & 7 February 2026",
    "April 2026",
    "2026-04-06",
    "6–7 April 2026",
    "Undated",
  ];
  const entries = labels.map((date) => ({ ...matrix, date }));
  assert.deepEqual(
    newestHackathons(entries).map((event) => event.date),
    [
      "6–7 April 2026",
      "2026-04-06",
      "April 2026",
      "1 & 7 February 2026",
      "6 February 2026",
      "TBC",
      "Undated",
    ],
  );
  assert.deepEqual(
    entries.map((event) => event.date),
    labels,
  );
});

test("initial archive stays compact with correctly labelled, independently reusable accordion panels", () => {
  const html = render(newestHackathons(events));
  assert.equal((html.match(/aria-expanded="true"/g) ?? []).length, 0);
  assert.equal((html.match(/aria-expanded="false"/g) ?? []).length, 6);
  assert.ok(html.includes("Showing 6 of 16 events"));
  assert.ok(html.includes("Show all 16 events"));
  assert.ok(html.includes("Mentoring<sup>12</sup>"));
  assert.ok(html.includes("Judging<sup>4</sup>"));
  assert.deepEqual(
    [...html.matchAll(/class="hk-event-name">([^<]+)/g)].map(
      (match) => match[1],
    ),
    [
      "PromptWars x TCU",
      "CodeSprint 2026",
      "NexHack 2.0",
      "CodePunk v2.0",
      "CODE 1",
      "Matrix 3.0",
    ],
  );
  assert.ok(html.includes("11 December 2026"));
  assert.ok(!html.includes('aria-haspopup="dialog"'));
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, target] of html.matchAll(/aria-controls="([^"]+)"/g))
    assert.ok(ids.includes(target));
  for (const [, label] of html.matchAll(/aria-labelledby="([^"]+)"/g))
    assert.ok(ids.includes(label));
  assert.equal((html.match(/role="region"[^>]*hidden=""/g) ?? []).length, 6);

  const twice = renderToStaticMarkup(
    createElement(
      Fragment,
      null,
      createElement(HackathonsArchive, { events }),
      createElement(HackathonsArchive, { events }),
    ),
  );
  const combinedIds = [...twice.matchAll(/\bid="([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.equal(new Set(combinedIds).size, combinedIds.length);
});

test("archive keeps personal roles distinct, excludes team counts, and sanitizes editable source links", () => {
  const html = render([
    {
      ...events[0],
      role: "Organizer",
      teams: 987654,
      link: "javascript:alert(1)",
    },
  ]);
  assert.ok(html.includes("Organising<sup>1</sup>"));
  assert.ok(html.includes(">Organizer</span>"));
  assert.ok(!html.includes("987654"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(!html.includes("View event post"));
  assert.ok(!html.includes("Show all"));
  assert.ok(!html.includes("hk-event-art"));
});

test("photo journal renders the supplied images separately with one shared viewer", () => {
  const moments = resolveHackathonMoments().slice(0, 3);
  const html = renderToStaticMarkup(
    createElement(HackathonsJournal, { moments }),
  );
  assert.equal((html.match(/<img\b/g) ?? []).length, moments.length);
  assert.ok(html.includes('loading="lazy"'));
  assert.ok(!html.includes('alt=""'));
  assert.equal(
    (html.match(/aria-haspopup="dialog"/g) ?? []).length,
    moments.length,
  );
  assert.equal((html.match(/<dialog\b/g) ?? []).length, 1);
  assert.ok(html.includes("Close photograph viewer"));
});

test("empty archive renders a useful message without dangling accordion IDs or a show-all action", () => {
  const html = render([]);
  assert.ok(html.includes("No published events"));
  assert.ok(
    html.includes("More experiences will appear here as the journal grows."),
  );
  assert.ok(!html.includes("aria-controls="));
  assert.ok(!html.includes("Show all"));
});
