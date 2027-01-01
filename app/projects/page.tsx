import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { withProjectImages } from "@/lib/page-images";
import { DEFAULT_CONTACT_EMAIL, isContactEmail } from "@/lib/contact-letter";
import ProjectGallery from "@/components/project-gallery";
import WorkHero from "@/components/work/work-hero";
import WorkMotion from "@/components/work/work-motion";
import ContributionCity from "@/components/work/contribution-city";
import ProjectsFooter from "@/components/work/projects-footer";
import { MotionLayer } from "@/components/shell";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return pageMetadata("projects", (await publicSettings())?.projectsImages?.share);
}

export default async function ProjectsPage() {
  const [items, settings, socials, profiles] = await Promise.all([
    published(repos.projects),
    publicSettings(),
    publicSocials(),
    published(repos.profile),
  ]);
  const person = profiles[0];
  const profileEmail = person?.email?.trim() || DEFAULT_CONTACT_EMAIL;
  const email = isContactEmail(profileEmail)
    ? profileEmail
    : DEFAULT_CONTACT_EMAIL;
  const location = person?.location?.trim() || "New Delhi, India";

  return (
    <div id="projects-top" className="work-desk-surface">
      <SeoJsonLd data={pageGraph("projects", { projects: items })} />
      <WorkMotion className="work-paper relative overflow-hidden">
        <WorkHero projects={withProjectImages(items, settings?.projectsImages, "desk")} />
      </WorkMotion>
      <ProjectGallery projects={withProjectImages(items, settings?.projectsImages, "gallery")} />
      <ContributionCity />
      <WorkMotion className="work-desk-surface px-5 pt-6 pb-16 sm:px-9 sm:pb-20 lg:px-14">
        <ProjectsFooter
          email={email}
          location={location}
          projectCount={items.length}
          socials={socials}
        />
      </WorkMotion>
      <MotionLayer />
    </div>
  );
}
