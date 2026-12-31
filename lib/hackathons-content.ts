import type { Hackathon } from "@/lib/validators/schemas";

type EventResearch = {
  id: string;
  name: string;
  icon: string;
  organizer: string;
  role: Hackathon["role"];
  date: string;
  location: string;
  officialUrl?: string;
};

/** Exact source identities keep researched details from surviving unrelated admin edits. */
const eventResearch: EventResearch[] = [
  {
    id: "hack-01",
    name: "Hack4Delhi",
    icon: "hack4delhi",
    organizer: "IEEE NSUT and HN India",
    role: "Mentor",
    date: "12 January 2026",
    location: "MCD Civic Centre, New Delhi",
    officialUrl: "https://events.vtools.ieee.org/m/527107",
  },
  {
    id: "hack-02",
    name: "hackCBS 8.0",
    icon: "hackcbs",
    organizer: "Kronos, SSCBS",
    role: "Mentor",
    date: "8–9 November 2025",
    location: "Shaheed Sukhdev College of Business Studies, New Delhi",
    officialUrl: "https://hackcbs-8.devfolio.co/",
  },
  {
    id: "33H5wcpKiTNmzmEFjT0Ii",
    name: "CodePunk v2.0",
    icon: "codepunk",
    organizer: "Droid & GLA University",
    role: "Judge",
    date: "11–12 April 2026",
    location: "GLA University, Mathura",
    officialUrl:
      "https://unstop.com/hackathons/codepunk-v20-gla-university-glau-uttar-pradesh-1649328/amp",
  },
  {
    id: "ZQKB-chKlvPHH_bSeaN0g",
    name: "SRM Builds 7.0",
    icon: "srm-builds",
    organizer: "VERGE 2026",
    role: "Mentor",
    date: "13–14 March 2026",
    location: "SRM University Delhi-NCR, Sonipat",
    officialUrl:
      "https://unstop.com/hackathons/srm-builds-70-verge-2026-srm-university-delhi-ncr-sonepat-1648620/amp",
  },
  {
    id: "4x7Hv-BM5CKVKB0Cjjujv",
    name: "VIBECODE </>",
    icon: "vibecode",
    organizer: "OSEN",
    role: "Judge",
    date: "24–30 March 2026",
    location: "Online",
    officialUrl: "https://luma.com/hn0ak2z3",
  },
  {
    id: "_UNcQTjOkjutffCsxmzqT",
    name: "AM Hacks 2.0",
    icon: "am-hacks",
    organizer: "AssetMerkle IGDTUW",
    role: "Mentor",
    date: "16–18 February 2026",
    location: "Online · IGDTUW, New Delhi",
  },
  {
    id: "FZsVWIadYkpK91_Ghbc5w",
    name: "Matrix 3.0",
    icon: "matrix",
    organizer: "InternWare – Internship Cell, IITM",
    role: "Mentor",
    date: "6–7 April 2026",
    location: "IITM Janakpuri, New Delhi",
    officialUrl: "https://matrix-3.devfolio.co/",
  },
  {
    id: "xgMMRuZ_ZHn-VH5kj-xbk",
    name: "NexHack 2.0",
    icon: "nexhack-2",
    organizer: "NexVerse IITM",
    role: "Mentor",
    date: "5 September 2026",
    location: "Online · IITM Janakpuri, New Delhi",
    officialUrl: "https://nexhack-2.devfolio.co/",
  },
  {
    id: "hack-03",
    name: "NexHack",
    icon: "nexhack-gu",
    organizer: "Geeta University",
    role: "Mentor",
    date: "3–4 November 2025",
    location: "Geeta University, Panipat",
    officialUrl: "https://nexhackgu.devfolio.co/",
  },
  {
    id: "iHIBFBaP4UX97_L7E1B-_",
    name: "CODE 1",
    icon: "code-1",
    organizer: "Collazon and the Department of AI and Machine Learning, ADGIPS",
    role: "Mentor",
    date: "10 April 2026",
    location:
      "Dr. Akhilesh Das Gupta Institute of Professional Studies, New Delhi",
    officialUrl:
      "https://unstop.com/hackathons/code-1-dr-akhilesh-das-gupta-institute-of-professional-studies-1655695",
  },
  {
    id: "hack-quanta-2025",
    name: "Hack Quanta",
    icon: "hack-quanta",
    organizer: "Department of CSE and Geek Room JIMS-EMTC",
    role: "Mentor",
    date: "5–6 September 2025",
    location: "JIMS Engineering Management Technical Campus, Greater Noida",
    officialUrl: "https://hack-quanta.vercel.app/",
  },
  {
    id: "ctrl-alt-vibe-2025",
    name: "Ctrl+Alt+Vibe",
    icon: "ctrl-alt-vibe",
    organizer: "Microsoft Student Chapter, MSIT",
    role: "Mentor",
    date: "21 November 2025",
    location: "Maharaja Surajmal Institute of Technology, New Delhi",
    officialUrl: "https://ctrlaltvibe.devfolio.co/",
  },
  {
    id: "nerdz-2026",
    name: "NERDZ ’26 Hackathon",
    icon: "nerdz",
    organizer: "Department of Computer Science and Engineering, SEST",
    role: "Mentor",
    date: "5 February 2026",
    location: "Jamia Hamdard University, New Delhi",
    officialUrl:
      "https://www.linkedin.com/posts/jamiahamdard-sest_nerdz-jamiahamdard-nerdz2026-activity-7424122089961615360-1v1K",
  },
  {
    id: "digital-cyberhunt-2026",
    name: "Digital CyberHunt CTF",
    icon: "digital-cyberhunt",
    organizer: "GDG IILM University, ThunderCipher and Geek Room MSIT",
    role: "Mentor",
    date: "1 & 7 February 2026",
    location: "IILM University, Greater Noida",
    officialUrl:
      "https://unstop.com/hackathons/digital-cyberhunt-ctf-geek-room-msit-1612526",
  },
  {
    id: "m1ng_Uz-M-MoQpF-aAcoL",
    name: "CodeSprint 2026",
    icon: "codesprint",
    organizer: "Elite Coders & ACM UPES",
    role: "Judge",
    date: "22 November 2026",
    location: "UPES, Bidholi campus, Dehradun",
    officialUrl: "https://codesprint-by-elitecoders.devpost.com/",
  },
  {
    id: "promptwars-tcu-2026",
    name: "PromptWars x TCU",
    icon: "promptwars",
    organizer: "TCU",
    role: "Judge",
    date: "11 December 2026",
    location: "Online",
    officialUrl:
      "https://hack2skill.com/event/promptwars-x-technicalcommunityuniversity",
  },
];

function researchFor(event: Hackathon): EventResearch | undefined {
  return eventResearch.find(
    (entry) =>
      entry.id === event.id &&
      entry.name === event.name &&
      entry.organizer === event.organizer &&
      entry.role === event.role &&
      entry.date === event.date,
  );
}

export function safeHackathonLink(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function hackathonDisplayDate(event: Hackathon): string | undefined {
  return event.date.trim() || undefined;
}

// Dates are editable labels, including ranges like “6–7 April” and “1 & 7 February”.
// Sort by the last day, leaving unrecognised dates at the end in editorial order.
const months =
  "January February March April May June July August September October November December".split(
    " ",
  );

function eventDateKey({ date }: Hackathon) {
  const label = date.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  if (iso) return Number(iso.slice(1).join(""));
  const match = /(?:(\d{1,2})\s+)?([a-z]+)\s+(\d{4})$/i.exec(label);
  if (!match) return 0;
  const month = months.findIndex(
    (name) => name.toLowerCase() === match[2].toLowerCase(),
  );
  return month < 0
    ? 0
    : +match[3] * 10000 + (month + 1) * 100 + Number(match[1] || 0);
}

export function newestHackathons(events: Hackathon[]) {
  return [...events].sort((a, b) => eventDateKey(b) - eventDateKey(a));
}

export function getHackathonIcon(event: Hackathon): string | undefined {
  if (event.iconUrl) return event.iconUrl;
  const icon = researchFor(event)?.icon;
  return icon ? `/journey/hackathons/${icon}.webp` : undefined;
}

export function getHackathonContext(event: Hackathon):
  | {
      location: string;
      officialUrl?: string;
    }
  | undefined {
  const research = researchFor(event);
  return research
    ? { location: research.location, officialUrl: research.officialUrl }
    : undefined;
}

export function getHackathonSource(event: Hackathon):
  | {
      href: string;
      label: string;
    }
  | undefined {
  const href = safeHackathonLink(event.link);
  if (!href) return undefined;
  if (href === researchFor(event)?.officialUrl)
    return { href, label: "Official event" };
  if (href.endsWith(".pdf#page=2")) return { href, label: "University report" };
  if (href.endsWith("/mentors")) return { href, label: "Mentor lineup" };
  return { href, label: "View event post" };
}
