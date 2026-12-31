import Link from "next/link";
import type { ReactNode } from "react";
import { SampleForm } from "../_components/pages/cases/momentum";
import { grounds } from "../_components/pages/grounds";
import { edge, JsonLd, onGround, PageEnd, Picture, title } from "../_components/pages/parts";
import ProjectWall from "../_components/pages/stage/ProjectWall";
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
const framed = "rounded-[3px] shadow-[0_24px_70px_-22px_rgb(0_0_0/.6)]";

type Entry = { slug: string; type: string; line: string; picture: ReactNode; /** Words beside the picture, or above a picture as wide as the page. */ layout: "left" | "right" | "above" };

/** Client work first, then OPI and our own projects. Each fills the screen in its own colours. */
const entries: Entry[] = [
  { slug: "momentum-international", type: "Client project · Document digitization", line: "Handwritten survey forms, read by AI and checked by people, end up in Excel.", layout: "left",
    picture: <div className="relative pb-[6%] pl-[20%]"><Picture shot={main("momentum-main", [1728, 1080])} className={framed} /><SampleForm className="!absolute bottom-0 left-0 w-[40%]" /></div> },
  { slug: "cuibex-crm", type: "Client project · CRM", line: "Finds businesses, reads their websites and prepares outreach a person approves.", layout: "above", picture: <Picture shot={main("cuibex-main", [1600, 1000])} className={framed} /> },
  { slug: "alaya-eye-care", type: "Client project · Clinical documentation", line: "One eye examination form that writes the patient report.", layout: "right", picture: <Picture shot={main("alaya-main", [1920, 1200])} className={framed} /> },
  { slug: "opi", type: "ONEXA framework · Reasoning and decisions", line: "ONEXA Personalized Intelligence: the reasoning behind our solutions, and a capability we integrate into client workflows.", layout: "left", picture: <ProjectMotif index={8} className="mx-auto h-[min(72svh,88vw)]" /> },
  { slug: "insight-crm", type: "ONEXA project · CRM and research", line: "Keeps what is known about a business apart from what is only possible.", layout: "above", picture: <Picture shot={{ src: "/projects/insight/findings.webp", size: [1640, 1125], alt: "Insight’s research on a sample dental clinic, with evidence, a possible opportunity and unknowns" }} className={framed} /> },
  { slug: "onexa-visionary", type: "ONEXA project · Voice assistant", line: "A desktop assistant you speak to, with files and commands within reach.", layout: "right", picture: <Picture shot={main("visionary-main", [1048, 655])} className={framed} /> },
  { slug: "mediguide-ai", type: "ONEXA project · Health information", line: "Turns symptoms in everyday words into structured, careful information.", layout: "left", picture: <Picture shot={{ src: "/projects/mediguide/summary.webp", size: [1600, 1000], alt: projectMedia["mediguide-detail-1"]!.alt }} className={framed} /> },
  { slug: "finwise-ai", type: "ONEXA project · Personal finance", line: "Code does the arithmetic. AI explains what it means.", layout: "right", picture: <Picture shot={main("finwise-main", [1600, 1000])} className={framed} /> },
  { slug: "face-recognition", type: "ONEXA project · Computer vision", line: "Takes attendance by face, but only after a blink.", layout: "left", picture: <Picture shot={main("face-recognition-main", [1104, 620])} className={framed} /> },
];

/** Where the words stand, how wide the screen is, and the side it swings in from. */
const layouts = {
  left: { row: "lg:grid lg:min-h-[96svh] lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:gap-[5vw]", words: "", screen: "screen-arrive-right" },
  right: { row: "lg:grid lg:min-h-[96svh] lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:items-center lg:gap-[5vw]", words: "lg:order-2", screen: "screen-arrive-left" },
  above: { row: "", words: "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16", screen: "screen-arrive" },
};

export default function ProjectsPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Projects", path: "/projects" }], organizationNode, {
        "@type": "CollectionPage", "@id": `${SITE_URL}/projects#page`, url: `${SITE_URL}/projects`, name: "Projects by ONEXA", description, publisher: organization,
        mainEntity: { "@type": "ItemList", itemListElement: entries.map(({ slug }, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/projects/${slug}`, name: projects.find((project) => project.slug === slug)!.name })) },
      })} />
      <main id="main-content" tabIndex={-1}>
        <header className="pb-14 pt-[116px] md:flex md:min-h-[100svh] md:flex-col md:justify-between md:gap-8 md:pb-[7svh] md:pt-[128px]">
          <div className={`${edge} lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16`}>
            <h1 className={`${title} text-[clamp(3rem,8.6vw,9rem)] text-[var(--pure-white)]`}>Projects</h1>
            <p className="mt-6 max-w-[44ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:mb-2">Three systems built for clients, and six of our own. Every case study explains the problem, how the software works, and where its limits are.</p>
          </div>
          <div className="mt-10 md:mt-0"><ProjectWall /></div>
        </header>

        <ul>
          {entries.map(({ slug, type, line, picture, layout }) => {
            const project = projects.find((item) => item.slug === slug)!;
            const { row, words, screen } = layouts[layout];
            return (
              <li key={slug} style={onGround(grounds[project.id])} className="group relative overflow-clip">
                <div className={`py-14 lg:py-24 ${edge} ${row}`}>
                  <div className={words}>
                    <div>
                      <p className="text-[15px] text-[var(--soft)]">{type}</p>
                      <h2 className={`mt-4 max-w-[12ch] text-balance font-medium leading-[.96] tracking-[-.045em] ${layout === "above" ? "text-[clamp(2.6rem,7.6vw,8rem)]" : "text-[clamp(2.5rem,5vw,5.2rem)]"}`}>
                        {/* The whole scene opens the case study. */}
                        <Link href={`/projects/${slug}`} className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-8 focus-visible:after:outline-current">{project.name}</Link>
                      </h2>
                    </div>
                    <div>
                      <p className="mt-5 max-w-[38ch] text-pretty text-lg leading-8 text-[var(--soft)]">{line}</p>
                      <p aria-hidden="true" className="mt-5 inline-flex items-center gap-2.5 border-b border-[var(--line)] pb-1 font-medium transition-colors duration-300 group-hover:border-current">Read the case study<span className="transition-transform duration-300 group-hover:translate-x-1">→</span></p>
                    </div>
                  </div>
                  <div className={`relative z-20 mt-10 lg:mt-0 ${layout === "above" ? "lg:mt-16" : ""} pointer-events-none`}><div className={screen}><div className="transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.02] motion-reduce:transform-none">{picture}</div></div></div>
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
