import Link from "next/link";
import { company, founders } from "../company";
import { grounds } from "../_components/pages/grounds";
import { edge, JsonLd, onGround, PageEnd, Pairs, Prose, Section, textLink, title } from "../_components/pages/parts";
import { serviceList } from "../_components/pages/serviceList";
import { philosophy, vision } from "../_components/onexContent";
import { processSteps } from "../_components/processSteps";
import { projects } from "../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, personNodes, SITE_URL } from "../siteInfo";

const description = "ONEXA is a Forward Deployed AI Engineering company in Lahore, Pakistan, founded in 2026. What we do, who leads it, how we work and what we build with.";
export const metadata = pageMetadata({ path: "/about", title: "About ONEXA: Forward Deployed AI Engineering", description });

const clients = ["momentum-international", "cuibex-crm", "alaya-eye-care"].map((slug) => projects.find((project) => project.slug === slug)!);
const clientLines: Record<string, string> = { "momentum-international": "Handwritten survey forms, turned into Excel records.", "cuibex-crm": "Finding, researching and contacting new customers.", "alaya-eye-care": "Eye examination reports, written by the form itself." };

export default function AboutPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "About", path: "/about" }], organizationNode, ...personNodes, { "@type": "AboutPage", "@id": `${SITE_URL}/about#page`, url: `${SITE_URL}/about`, name: "About ONEXA", description, mainEntity: organization })} />
      <main id="main-content" tabIndex={-1} className={edge}>
        <header className="pb-16 pt-[140px] lg:pb-28 lg:pt-[200px]">
          <h1 className={`${title} max-w-[17ch] text-[clamp(2.6rem,6.6vw,6.6rem)] text-[var(--pure-white)]`}>ONEXA builds software that takes work off people’s hands.</h1>
          <p className="mt-8 max-w-[56ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:ml-auto lg:mr-[8%] lg:mt-14 lg:text-xl lg:leading-9">{company.positioning} {company.location}</p>
        </header>

        <Section name="What we do">
          <Prose><p>Most of our work starts with a task that people repeat every day: copying a form, rebuilding a report, researching a company, moving details from one tool to another. We study that task, then build the software that carries it.</p></Prose>
          <ul className="mt-8 grid border-t border-white/12 sm:grid-cols-2 sm:gap-x-10">
            {serviceList.map(({ slug, name }) => <li key={slug} className="border-b border-white/12"><Link href={`/services/${slug}`} className="group flex min-h-14 items-center justify-between gap-4 text-lg text-[var(--pure-white)]">{name}<span aria-hidden="true" className="text-[var(--cool-steel)] transition-transform duration-300 group-hover:translate-x-1">→</span></Link></li>)}
          </ul>
        </Section>

        <Section name="What “forward deployed” means">
          <Prose><p>The engineers who write the code start inside your process. They follow a real case, build a first version around it, and change it with the people who use it. We learn how the work is done before we decide where AI belongs in it.</p></Prose>
          <Link href="/services/forward-deployed-ai-engineering" className={`${textLink} mt-3`}>More about this way of working</Link>
        </Section>

        <Section name="Who leads ONEXA">
          <Prose><p>ONEXA started in {company.founded}. It is founded and led by its founding partners.</p></Prose>
          <ul className="mt-8 grid border-t border-white/12 sm:grid-cols-2 sm:gap-x-10">
            {founders.map(({ id, name, role, summary }) => (
              <li key={id} className="group relative border-b border-white/12 py-6">
                <h3 className="text-[clamp(1.5rem,2.2vw,2.1rem)] font-medium leading-tight tracking-[-.03em] text-[var(--pure-white)]"><Link href={`/founders#${id}`} className="after:absolute after:inset-0">{name}</Link></h3>
                <p className="mt-1.5 text-[#a8c7ec]">{role}</p>
                <p className="mt-3 max-w-[40ch] text-pretty leading-7 text-[#b7c1d2]">{summary}</p>
              </li>
            ))}
          </ul>
          <Link href="/founders" className={`${textLink} mt-5`}>Meet the founders</Link>
        </Section>

        <Section name="Who we have built for" wide>
          <ul className="grid gap-px md:grid-cols-3">
            {clients.map((project) => (
              <li key={project.slug}>
                <Link href={`/projects/${project.slug}`} style={onGround(grounds[project.id])} className="group flex h-full min-h-[230px] flex-col justify-between gap-10 p-6 focus-visible:-outline-offset-4 lg:min-h-[320px] lg:p-8">
                  <span className="max-w-[11ch] text-[clamp(1.7rem,2.5vw,2.5rem)] font-medium leading-none tracking-[-.035em]">{project.name}</span>
                  <span className="flex items-end justify-between gap-6 leading-6 text-[var(--soft)]"><span className="max-w-[26ch]">{clientLines[project.slug]}</span><span aria-hidden="true" className="text-xl text-[var(--ink)] transition-transform duration-300 group-hover:translate-x-1">→</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[64ch] text-pretty leading-7 text-[#b7c1d2]">Alongside client work we build our own projects, from a research CRM to a desktop voice assistant. They are where we explore ideas of our own.</p>
          <Link href="/projects" className={`${textLink} mt-3`}>See all nine projects</Link>
        </Section>

        <Section name="How we use AI">
          <Pairs items={[
            ["AI reads and drafts", "Language models are good with handwriting, websites and first drafts. That is where we use them."],
            ["Code calculates and checks", "Totals, limits and rules belong in ordinary code, which gives the same answer every time."],
            ["People decide", "Someone approves before a record is saved or an email leaves. The software makes that step quick."],
            ["Unknown stays unknown", "When a model cannot read or support something, our systems leave it blank and say so."],
          ]} />
          <Link href="/articles/how-to-stop-an-llm-from-guessing" className={`${textLink} mt-5`}>Read how we stop a model from guessing</Link>
        </Section>

        <Section name="How a project runs">
          <Pairs ordered items={processSteps.map(({ phase, description: text }) => [phase, text] as const)} />
        </Section>

        <Section name="What we build with">
          <Pairs items={[
            ["AI and language models", "Google Gemini, OpenAI models, retrieval over an organization’s own documents, computer vision."],
            ["Back end", "Python and FastAPI for services, data processing and integrations. Streamlit for quick prototypes."],
            ["Web interfaces", "Next.js, React and TypeScript, designed for phones as well as desks."],
            ["Desktop software", "Python with PyQt6, where an application has to live on the computer itself."],
            ["Documents and data", "Excel and Word output, form reading, and data taken from public web pages."],
            ["3D and motion", "Three.js and WebGL, as on our own home page."],
          ]} />
        </Section>

        <section aria-labelledby="vision-title" className="border-t border-white/12 py-16 lg:py-28">
          <h2 id="vision-title" className={`${title} text-[clamp(2.2rem,5.4vw,5rem)] text-[var(--pure-white)]`}>One Vision.<br />Next Generation.</h2>
          <p className="mt-8 max-w-[52ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:mt-12 lg:text-xl lg:leading-9">{vision.join(" ")}</p>
          <ul className="mt-12 grid gap-8 lg:mt-20 lg:grid-cols-3 lg:gap-14">
            {philosophy.principles.map(({ number, title: name, description: text }) => <li key={number} className="border-t border-white/25 pt-5"><h3 className="text-xl font-medium tracking-[-.02em] text-[var(--pure-white)]">{name}</h3><p className="mt-2 max-w-[38ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></li>)}
          </ul>
        </section>
      </main>
      <PageEnd name="Tell us what slows you down." text="A few sentences about the task are enough: what it is, who does it, and how often. We will reply with questions, not a sales pitch." subject="Project inquiry" />
    </>
  );
}
