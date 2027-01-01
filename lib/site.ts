// One preferred origin for metadata, search files and permanent host redirects.
// Preview/local deployments intentionally keep the production canonical.
export const SITE_URL = "https://takneekitanmay.tech";
export const SITE_NAME = "Tanmay Tiwari";
export const HOME_SOCIAL_IMAGE_PATH = "/social-preview/home-hero.png";
export const SITE_ALIASES = [
  "takneekitanmay.vercel.app",
  "www.takneekitanmay.tech",
];

export function siteUrl(path = "/") {
  return `${SITE_URL}${path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`}`;
}

export const publicPages = {
  home: {
    path: "/",
    label: "Home",
    title: "Tanmay Tiwari | Full-Stack Developer & HackShastra Co-founder",
    description:
      "Tanmay Tiwari is a full-stack developer and HackShastra co-founder in New Delhi. Explore interactive web projects, hackathon mentoring and community work.",
  },
  about: {
    path: "/about",
    label: "About",
    title: "About Tanmay Tiwari | Developer & Community Builder",
    description:
      "Meet Tanmay Tiwari, a full-stack developer in New Delhi and HackShastra co-founder. Read about his technical practice, experience and community involvement.",
  },
  projects: {
    path: "/projects",
    label: "Projects",
    title: "Software & Interactive Web Projects | Tanmay Tiwari",
    description:
      "Explore Tanmay Tiwari’s projects: Unoverse, Spools, Baithak and more. Browse real-time apps, 3D web experiences, source code and technical case studies.",
  },
  hackathons: {
    path: "/hackathons",
    label: "Hackathons",
    title: "Hackathon Mentoring & Judging | Tanmay Tiwari",
    description:
      "Explore Tanmay Tiwari’s hackathon journal, with event-specific mentoring, judging and organizing roles, builder experiences and links to the events.",
  },
  hackshastra: {
    path: "/hackshastra",
    label: "HackShastra",
    title: "HackShastra Community & Events | Tanmay Tiwari",
    description:
      "Discover HackShastra, the student builder community co-founded by Tanmay Tiwari. Explore its hackathons, campus chapters, community events and official links.",
  },
  contact: {
    path: "/contact",
    label: "Contact",
    title: "Contact Tanmay Tiwari",
    description:
      "Write to Tanmay Tiwari, find his email address, or connect with him on LinkedIn and other platforms.",
  },
} as const;

export type PublicPage = keyof typeof publicPages;

export const PAGE_SOCIAL_IMAGE_PATHS: Record<PublicPage, string> = {
  home: HOME_SOCIAL_IMAGE_PATH,
  about: "/social-preview/about.png",
  projects: "/social-preview/projects.png",
  hackathons: "/social-preview/hackathons.png",
  hackshastra: "/social-preview/hackshastra.png",
  contact: "/social-preview/contact.png",
};

export const PROJECT_SOCIAL_IMAGE_PATHS: Record<string, string> = {
  unoverse: "/social-preview/project-unoverse.png",
  spools: "/social-preview/project-spools.png",
  "hackshastra-website": "/social-preview/project-hackshastra-website.png",
  baithak: "/social-preview/project-baithak.png",
  "3d-shirt-showcaser": "/social-preview/project-3d-shirt-showcaser.png",
  resumify: "/social-preview/project-resumify.png",
  "apple-iphone-15-pro-website":
    "/social-preview/project-apple-iphone-15-pro-website.png",
};
