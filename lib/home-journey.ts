import { resolveHackShastraEvents } from "./hackshastra-content";
import {
  getHackathonContext,
  getHackathonIcon,
  getHackathonSource,
  hackathonDisplayDate,
} from "./hackathons-content";
import { projectFirstCommits } from "./journey-projects";
import type { CommunityEvent, Experience, Hackathon, Project } from "./validators/schemas";

export type Destination = {
  id: string;
  lane: "Experience" | "Projects" | "Events" | "Mentoring" | "Judging";
  title: string;
  role: string;
  date: string;
  // Inclusive calendar months. A year alone must never imply a particular month.
  start?: number;
  end?: number;
  year?: number;
  day?: number;
  current?: boolean;
  place?: string;
  organizer?: string;
  description: string;
  image?: string;
  imageAlt?: string;
  link?: { href: string; label: string };
  achievements?: string[];
};

const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const projectMonth = new Intl.DateTimeFormat("en-US", {
  month: "long", year: "numeric", timeZone: "UTC",
});

function calendarDate(text: string) {
  const year = Number(text.match(/\b(?:19|20)\d{2}\b/)?.[0]) || undefined;
  if (!year) return {};
  const name = text.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)?.[1];
  const numeric = text.match(/^(?:\d{1,2}|\d{4})[-/](\d{1,2})(?:[-/]|$)/);
  const month = name ? months.indexOf(name) : Number(numeric?.[1]) - 1;
  if (!(month >= 0 && month < 12)) return { year };
  const start = year * 12 + month;
  return { year, start, end: start };
}

export function homeJourney(
  experiences: Experience[],
  events: CommunityEvent[],
  hackathons: Hackathon[],
  { today = new Date(), projects = [] }: { today?: Date; projects?: Project[] } = {},
) {
  const now = today.getUTCFullYear() * 12 + today.getUTCMonth();
  const destinations: Destination[] = [];
  for (const item of experiences) {
    if (item.isPublished === false) continue;
    const [from, to] = item.period.split(/\s*[–—]\s*|\s+-\s+|\s+to\s+/i);
    const current = /\b(present|current|now|ongoing)\b/i.test(item.period);
    const date = calendarDate(from);
    const end = current ? now : calendarDate(to ?? from).start;
    destinations.push({
      id: `work:${item.id}`, lane: "Experience", title: item.company,
      role: item.role, date: item.period, ...date,
      end: date.start === undefined ? undefined : Math.max(end ?? date.start, date.start),
      current, place: item.location, description: item.description,
      achievements: item.achievements.slice(0, 2),
    });
  }
  for (const event of resolveHackShastraEvents(events)) {
    destinations.push({
      id: `event:${event.id}`, lane: "Events", title: event.title,
      role: event.role, date: event.date, ...calendarDate(event.date),
      place: event.location, description: event.description,
      image: event.image, imageAlt: event.imageAlt,
      link: event.href ? { href: event.href, label: "View event" } : undefined,
    });
  }
  for (const item of hackathons) {
    if (item.isPublished === false) continue;
    const date = hackathonDisplayDate(item) ?? "";
    destinations.push({
      id: `hack:${item.id}`,
      lane: item.role === "Judge" ? "Judging" : item.role === "Mentor" ? "Mentoring" : "Events",
      title: item.name, role: item.role, date, ...calendarDate(date),
      organizer: item.organizer, place: getHackathonContext(item)?.location,
      image: getHackathonIcon(item), imageAlt: `${item.name} artwork`,
      description: item.description, link: getHackathonSource(item),
    });
  }
  for (const project of projects) {
    if (project.isPublished === false) continue;
    const firstCommit = projectFirstCommits.get(project.slug);
    const date = firstCommit ? projectMonth.format(new Date(firstCommit)) : project.year;
    destinations.push({
      id: `project:${project.id}`, lane: "Projects", title: project.title,
      role: project.category, date, ...calendarDate(date),
      day: firstCommit ? Number(firstCommit.slice(8)) : undefined,
      description: project.description,
      image: project.cover.url, imageAlt: project.cover.alt,
      link: { href: `/projects/${project.slug}`, label: "View project" },
    });
  }
  // Keep markers grouped by month, but navigate a busy month in calendar order.
  const order = (item: Destination) => {
    if (item.start === undefined) return item.year ? item.year * 12 + 11.99 : Infinity;
    const day = item.day ?? Number(item.date.match(/^(\d{1,2})\b/)?.[1] ?? 0);
    return item.start + day / 32;
  };
  destinations.sort((a, b) => order(a) - order(b));
  return { destinations, now };
}
