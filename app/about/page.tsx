import Link from "next/link";
import { company, founders } from "../company";
import { grounds } from "../_components/pages/grounds";
import { copy, edge, heading, JsonLd, large, onGround, PageEnd, Pairs, Picture, Prose, Section, type Shot, textLink, title } from "../_components/pages/parts";
import Chapter from "../_components/pages/stage/Chapter";
import type { Stop } from "../_components/pages/stage/exhibits";
import ScrollStage from "../_components/pages/stage/ScrollStage";
import { serviceList } from "../_components/pages/serviceList";
import { philosophy, vision } from "../_components/onexContent";
import StaticCrystal from "../_components/StaticCrystal";
import { processSteps } from "../_components/processSteps";
import { projectMedia } from "../_components/projects/projectMedia";
import { projects } from "../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, personNodes, SITE_URL } from "../siteInfo";

const description = "ONEXA is a Forward Deployed AI Engineering company in Lahore, Pakistan, founded in 2026. What we do, who leads it, how we work and what we build with.";
export const metadata = pageMetadata({ path: "/about", title: "About ONEXA: Forward Deployed AI Engineering", description });

const clients = ["momentum-international", "cuibex-crm", "alaya-eye-care"].map((slug) => projects.find((project) => project.slug === slug)!);
const clientLines: Record<string, string> = { "momentum-international": "Handwritten survey forms, turned into Excel records.", "cuibex-crm": "Finding, researching and contacting new customers.", "alaya-eye-care": "Eye examination reports, written by the form itself." };

const clientShots: Record<string, Shot> = {
  "momentum-international": { src: projectMedia["momentum-main"]!.src, size: [1728, 1080], alt: "" },
  "cuibex-crm": { src: projectMedia["cuibex-main"]!.src, size: [1600, 1000], alt: "" },
  "alaya-eye-care": { src: projectMedia["alaya-main"]!.src, size: [1920, 1200], alt: "" },
};

/** The objects of the opening chapters, in their order. */
const stops: Stop[] = [
  { exhibit: "automation", at: [0.5, 0], size: 0.72 },
  { exhibit: "discover", at: [-0.5, 0], size: 0.86, turn: 0.35 },
  { exhibit: "systems", at: [0.52, 0], size: 0.72 },
  { exhibit: "develop", at: [-0.52, 0], size: 0.8, turn: 0.3 },
  { exhibit: "evolve", at: [0.5, 0], size: 0.86, turn: -0.25 },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "About", path: "/about" }], organizationNode, ...personNodes, { "@type": "AboutPage", "@id": `${SITE_URL}/about#page`, url: `${SITE_URL}/about`, name: "About ONEXA", description, mainEntity: organization })} />
      <main id="main-content" tabIndex={-1}>
        <ScrollStage phone="pinned" stops={stops} fallback={<StaticCrystal accent="#1677FF" className="inset-x-0 bottom-4 top-20" />}>
          <Chapter>
            <h1 className={`${title} text-[clamp(2.5rem,5.2vw,5.4rem)] text-[var(--pure-white)]`}>ONEXA builds software that takes work off people’s hands.</h1>
            <p className="mt-7 max-w-[46ch] text-pretty text-lg leading-8 text-[#b7c1d2]">{company.positioning} {company.location}</p>
          </Chapter>

          <Chapter side="right" labelledBy="deployed-title">
            <h2 id="deployed-title" className={large}>We start inside your process.</h2>
            <div className="mt-6"><Prose><p>That is what “forward deployed” means. The engineers who write the code follow a real case, build a first version around it, and change it with the people who use it. We learn how the work is done before we decide where AI belongs in it.</p></Prose></div>
            <Link href="/services/forward-deployed-ai-engineering" className={`${textLink} mt-3`}>More about this way of working</Link>
          </Chapter>

          <Chapter labelledBy="ai-title">
            <h2 id="ai-title" className={large}>AI reads. Code checks. People decide.</h2>
            <dl className="mt-8 space-y-6">
              {[
                ["AI reads and drafts", "Language models are good with handwriting, websites and first drafts. That is where we use them."],
                ["Code calculates and checks", "Totals, limits and rules belong in ordinary code, which gives the same answer every time."],
                ["People decide", "Someone approves before a record is saved or an email leaves. The software makes that step quick."],
                ["Unknown stays unknown", "When a model cannot read or support something, our systems leave it blank and say so."],
              ].map(([name, text]) => <div key={name}><dt className="text-lg font-medium tracking-[-.015em] text-[var(--pure-white)]">{name}</dt><dd className="mt-1 max-w-[52ch] text-pretty leading-7 text-[#b7c1d2]">{text}</dd></div>)}
            </dl>
            <Link href="/articles/how-to-stop-an-llm-from-guessing" className={`${textLink} mt-5`}>Read how we stop a model from guessing</Link>
          </Chapter>

          <Chapter side="right" labelledBy="runs-title">
            <h2 id="runs-title" className={large}>How a project runs</h2>
            <ol className="mt-8 space-y-6">
              {processSteps.map(({ phase, description: text }, i) => <li key={phase} className="grid grid-cols-[1.75rem_1fr]"><span aria-hidden="true" className="text-lg leading-7 tabular-nums text-[var(--cool-steel)]">{i + 1}</span><div><h3 className="text-lg font-medium tracking-[-.015em] text-[var(--pure-white)]">{phase}</h3><p className="mt-1 max-w-[50ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></div></li>)}
            </ol>
          </Chapter>

          <Chapter labelledBy="vision-title">
            <h2 id="vision-title" className={`${title} text-[clamp(2.6rem,5.6vw,6rem)] text-[var(--pure-white)]`}>One Vision.<br />Next Generation.</h2>
            <p className="mt-7 max-w-[46ch] text-pretty text-lg leading-8 text-[#b7c1d2]">{vision.join(" ")}</p>
          </Chapter>
        </ScrollStage>

        <div className={`relative bg-[var(--midnight-black)] ${edge}`}>
          <ul className="grid gap-10 border-t border-white/12 py-14 md:grid-cols-3 lg:gap-14 lg:py-24">
            {philosophy.principles.map(({ number, title: name, description: text }) => <li key={number}><h2 className="text-[clamp(1.7rem,2.7vw,2.6rem)] font-medium leading-none tracking-[-.035em] text-[var(--pure-white)]">{name}</h2><p className="mt-4 max-w-[38ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></li>)}
          </ul>

          <section aria-labelledby="leads-title" className="border-t border-white/12 py-14 lg:py-24">
            <h2 id="leads-title" className={heading}>Led by its founding partners</h2>
            <ul className="mt-8 grid gap-x-14 md:grid-cols-2 lg:mt-14">
              {founders.map(({ id, name, role, summary }) => (
                <li key={id} className="group relative border-t border-white/12 py-8 md:border-t-0 md:py-0">
                  <h3 className={`${title} text-[clamp(2.6rem,6.3vw,6.6rem)] text-[var(--metallic-silver)] transition-colors duration-300 group-hover:text-[var(--pure-white)]`}><Link href={`/founders#${id}`} className="after:absolute after:inset-0">{name}</Link></h3>
                  <p className="mt-5 text-lg text-[#a8c7ec]">{role}</p>
                  <p className="mt-2 max-w-[44ch] text-pretty leading-7 text-[#b7c1d2]">{summary}</p>
                </li>
              ))}
            </ul>
            <Link href="/founders" className={`${textLink} mt-6`}>Meet the founders</Link>
          </section>
        </div>

        <section aria-labelledby="clients-title" className="relative bg-[var(--midnight-black)]">
          <div className={edge}><h2 id="clients-title" className={`${heading} border-t border-white/12 pb-8 pt-14 lg:pb-14 lg:pt-24`}>Who we have built for</h2></div>
          <ul className="grid md:grid-cols-3">
            {clients.map((project) => (
              <li key={project.slug}>
                <Link href={`/projects/${project.slug}`} style={onGround(grounds[project.id])} className="group flex h-full flex-col justify-between overflow-clip focus-visible:-outline-offset-4 md:min-h-[78svh]">
                  <span className="block p-6 lg:p-10">
                    <span className="block max-w-[11ch] text-[clamp(1.9rem,3vw,3.1rem)] font-medium leading-none tracking-[-.04em]">{project.name}</span>
                    <span className="mt-4 block max-w-[28ch] leading-7 text-[var(--soft)]">{clientLines[project.slug]}</span>
                    <span className="mt-5 inline-flex items-center gap-2.5 border-b border-[var(--line)] pb-1 font-medium">Read the case study<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></span>
                  </span>
                  <span className="screen-arrive ml-6 block lg:ml-10"><Picture shot={clientShots[project.slug]} className="!w-[150%] max-w-none rounded-tl-[3px]" /></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className={`py-10 lg:py-14 ${edge}`}>
            <p className={copy}>Alongside client work we build our own projects, from a research CRM to a desktop voice assistant. They are where we explore ideas of our own.</p>
            <Link href="/projects" className={`${textLink} mt-3`}>See all nine projects</Link>
          </div>
        </section>

        <div className={edge}>
          <Section name="What we do">
            <Prose><p>Most of our work starts with a task that people repeat every day: copying a form, rebuilding a report, researching a company, moving details from one tool to another. We study that task, then build the software that carries it.</p></Prose>
            <ul className="mt-8 grid border-t border-white/12 sm:grid-cols-2 sm:gap-x-10">
              {serviceList.map(({ slug, name }) => <li key={slug} className="border-b border-white/12"><Link href={`/services/${slug}`} className="group flex min-h-14 items-center justify-between gap-4 text-lg text-[var(--pure-white)]">{name}<span aria-hidden="true" className="text-[var(--cool-steel)] transition-transform duration-300 group-hover:translate-x-1">→</span></Link></li>)}
            </ul>
          </Section>

          <Section name="What we build with">
            <Pairs items={[
              ["AI and language models", "Google Gemini, OpenAI models, retrieval over an organization’s own documents, computer vision."],
              ["Back end", "Python and FastAPI for services, data processing and integrations. Streamlit for quick prototypes."],
              ["Web interfaces", "Next.js, React and TypeScript, designed for phones as well as desks."],
              ["Desktop software", "Python with PyQt6, where an application has to live on the computer itself."],
              ["Documents and data", "Excel and Word output, form reading, and data taken from public web pages."],
              ["3D and motion", "Three.js and WebGL, as on this page."],
            ]} />
          </Section>
        </div>
      </main>
      <PageEnd name="Tell us what slows you down." text="A few sentences about the task are enough: what it is, who does it, and how often. We will reply with questions, not a sales pitch." subject="Project inquiry" />
    </>
  );
}
