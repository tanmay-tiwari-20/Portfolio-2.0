import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth/session";
import { repos } from "@/lib/db";

export async function GET() {
  if (!(await currentAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [
    profile,
    experiences,
    projects,
    events,
    hackathons,
    socials,
    settings,
  ] = await Promise.all([
    repos.profile.getAll(),
    repos.experiences.getAll(),
    repos.projects.getAll(),
    repos.events.getAll(),
    repos.hackathons.getAll(),
    repos.socials.getAll(),
    repos.settings.getAll(),
  ]);
  return new NextResponse(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile,
        experiences,
        projects,
        events,
        hackathons,
        socials,
        settings,
      },
      null,
      2,
    ),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="portfolio-backup.json"',
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
