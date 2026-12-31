import Link from "next/link";
import type { ReactNode } from "react";
import { SampleForm } from "../_components/pages/cases/momentum";
import { grounds } from "../_components/pages/grounds";
import { edge, JsonLd, onGround, PageEnd, Picture, title } from "../_components/pages/parts";
import ProjectMotif from "../_components/projects/ProjectMotif";
import { projectMedia } from "../_components/projects/projectMedia";
import { projects } from "../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../siteInfo";

const description = "Projects engineered by ONEXA: client software for Momentum International, CUIBEX and Alaya Eye Care, the OPI framework, and our own AI, CRM and vision work.";
export const metadata = pageMetadata({ path: "/projects", title: "Projects: CRM, AI and Automation Software", description });

const main = (name: string, size: [number, number]) => {
  const media = projectMedia[name]!;
  return { src: media.src, size, alt: media.alt };
};
/** A screen that runs off the lower right of its tile. */
const cropped = "absolute left-6 top-0 !w-[max(118%,560px)] max-w-none rounded-tl-[3px] shadow-[0_0_44px_-12px_rgb(0_0_0/.5)] lg:left-10";

type Entry = { slug: string; type: string; line: string; span: string; picture: ReactNode; /** Text beside the picture instead of above it. */ beside?: boolean };

/** Client work first, then OPI and our own projects. Every row divides differently. */
const entries: Entry[] = [
  { slug: "momentum-international", type: "Client project · Document digitization", line: "Handwritten survey forms, read by AI and checked by people, end up in Excel.", span: "lg:col-span-12", beside: true,
    picture: <><SampleForm first className="!absolute left-6 top-8 w-[56%] max-w-[400px] lg:left-[4%] lg:top-14" /><Picture first shot={main("momentum-main", [1728, 1080])} className="absolute left-[38%] top-[34%] !w-[max(80%,420px)] max-w-none rounded-l-[3px] shadow-[0_18px_50px_-14px_rgb(34_33_30/.5)]" /></> },
  { slug: "cuibex-crm", type: "Client project · CRM", line: "Finds businesses, reads their websites and prepares outreach a person approves.", span: "lg:col-span-7", picture: <Picture shot={main("cuibex-main", [1600, 1000])} className={cropped} /> },
  { slug: "alaya-eye-care", type: "Client project · Clinical documentation", line: "One eye examination form that writes the patient report.", span: "lg:col-span-5", picture: <Picture shot={main("alaya-main", [1920, 1200])} className={`${cropped} !w-[max(150%,560px)]`} /> },
  { slug: "opi", type: "ONEXA framework · Reasoning and decisions", line: "ONEXA Personalized Intelligence: the reasoning behind our solutions, and a capability we integrate into client workflows.", span: "lg:col-span-12", beside: true, picture: <ProjectMotif index={8} className="absolute left-1/2 top-1/2 h-[88%] -translate-x-1/2 -translate-y-1/2" /> },
  { slug: "insight-crm", type: "ONEXA project · CRM and research", line: "Keeps what is known about a business apart from what is only possible.", span: "lg:col-span-5", picture: <Picture shot={{ src: "/projects/insight/findings.webp", size: [1640, 1125], alt: "Insight’s research on a sample dental clinic, with evidence, a possible opportunity and unknowns" }} className={`${cropped} !w-[max(140%,560px)]`} /> },
  { slug: "onexa-visionary", type: "ONEXA project · Voice assistant", line: "A desktop assistant you speak to, with files and commands within reach.", span: "lg:col-span-7", picture: <Picture shot={main("visionary-main", [1048, 655])} className="absolute inset-0 !h-full object-cover object-[50%_20%]" /> },
  { slug: "mediguide-ai", type: "ONEXA project · Health information", line: "Turns symptoms in everyday words into structured, careful information.", span: "lg:col-span-4", picture: <Picture shot={{ src: "/projects/mediguide/summary.webp", size: [1600, 1000], alt: projectMedia["mediguide-detail-1"]!.alt }} className={cropped} /> },
  { slug: "finwise-ai", type: "ONEXA project · Personal finance", line: "Code does the arithmetic. AI explains what it means.", span: "lg:col-span-4", picture: <Picture shot={main("finwise-main", [1600, 1000])} className={cropped} /> },
  { slug: "face-recognition", type: "ONEXA project · Computer vision", line: "Takes attendance by face, but only after a blink.", span: "lg:col-span-4", picture: <Picture shot={main("face-recognition-main", [1104, 620])} className="absolute inset-0 !h-full object-cover object-[50%_30%]" /> },
];

export default function ProjectsPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Projects", path: "/projects" }], organizationNode, {
        "@type": "CollectionPage", "@id": `${SITE_URL}/projects#page`, url: `${SITE_URL}/projects`, name: "Projects by ONEXA", description, publisher: organization,
        mainEntity: { "@type": "ItemList", itemListElement: entries.map(({ slug }, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/projects/${slug}`, name: projects.find((project) => project.slug === slug)!.name })) },
      })} />
      <main id="main-content" tabIndex={-1}>
        <header className={`${edge} pb-10 pt-[132px] lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16 lg:pb-14 lg:pt-[168px]`}>
          <h1 className={`${title} text-[clamp(2.9rem,8vw,8rem)] text-[var(--pure-white)]`}>Projects</h1>
          <p className="mt-6 max-w-[44ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:mb-2">Three systems built for clients, and six of our own. Every case study explains the problem, how the software works, and where its limits are.</p>
        </header>

        <ul className="grid gap-3 px-3 pb-16 sm:px-5 lg:grid-cols-12 lg:pb-28">
          {entries.map(({ slug, type, line, span, picture, beside }) => {
            const project = projects.find((item) => item.slug === slug)!;
            return (
              <li key={slug} style={onGround(grounds[project.id])} className={`group relative flex min-w-0 flex-col overflow-hidden rounded-[3px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--cyan-blue)] ${span} ${beside ? "lg:grid lg:min-h-[600px] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}>
                <div className={`flex flex-col p-6 lg:p-10 ${beside ? "lg:justify-between" : ""}`}>
                  <p className="text-sm text-[var(--soft)]">{type}</p>
                  <div className="mt-5">
                    <h2 className={`max-w-[13ch] text-balance font-medium leading-[.98] tracking-[-.04em] ${beside ? "text-[clamp(2.3rem,4.6vw,4.6rem)]" : "text-[clamp(2rem,3.2vw,3.2rem)]"}`}>
                      {/* The whole tile opens the case study. */}
                      <Link href={`/projects/${slug}`} className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none">{project.name}</Link>
                    </h2>
                    <p className="mt-4 max-w-[40ch] text-pretty leading-7 text-[var(--soft)] lg:text-[17px]">{line}</p>
                    <p aria-hidden="true" className="mt-5 inline-flex items-center gap-2.5 border-b border-[var(--line)] pb-1 font-medium transition-colors duration-300 group-hover:border-current">Read the case study<span className="transition-transform duration-300 group-hover:translate-x-1">→</span></p>
                  </div>
                </div>
                <div className={`relative min-h-[290px] overflow-hidden ${beside ? "sm:min-h-[420px]" : "flex-1 sm:min-h-[340px] lg:min-h-[380px]"}`}>
                  <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-2 motion-reduce:transform-none">{picture}</div>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
      <PageEnd name="Yours could be next." text="Describe the work you would like to hand over to software. If one of these projects is close to it, tell us which one." subject="Project inquiry" />
    </>
  );
}
