import type { MetadataRoute } from "next";
import { publicPages, SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Full-Stack Developer & HackShastra Co-founder`,
    short_name: "Takneeki Tanmay",
    description: publicPages.home.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0b080a",
    theme_color: "#e62429",
    lang: "en",
    categories: ["developer", "portfolio", "technology"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
