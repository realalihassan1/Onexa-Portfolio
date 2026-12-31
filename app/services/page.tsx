import Link from "next/link";
import { edge, JsonLd, PageEnd, Pairs, Section, textLink, title } from "../_components/pages/parts";
import Chapter from "../_components/pages/stage/Chapter";
import { serviceExhibits, type Stop } from "../_components/pages/stage/exhibits";
import ScrollStage from "../_components/pages/stage/ScrollStage";
import { serviceList } from "../_components/pages/serviceList";
import { servicePages } from "../_components/pages/services";
import StaticCrystal from "../_components/StaticCrystal";
import { projects } from "../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../siteInfo";

const description = "Services from ONEXA: Forward Deployed AI Engineering, AI orchestration, intelligent automation, AI agents, custom software engineering, CRM and AI integration.";
export const metadata = pageMetadata({ path: "/services", title: "Services: AI Orchestration, Automation and Software", description });

/** Every service has its own object, on the side its words leave free. */
const stops: Stop[] = [
  { exhibit: "experience", at: [0.54, 0], size: 0.78 },
  ...serviceList.map(({ slug }, i): Stop => ({ exhibit: serviceExhibits[slug], at: [i % 2 ? 0.5 : -0.5, 0], size: 0.76, turn: i % 2 ? -0.25 : 0.25 })),
];

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Services", path: "/services" }], organizationNode, {
        "@type": "CollectionPage", "@id": `${SITE_URL}/services#page`, url: `${SITE_URL}/services`, name: "Services by ONEXA", description, publisher: organization,
        mainEntity: { "@type": "ItemList", itemListElement: serviceList.map(({ slug, name }, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/services/${slug}`, name })) },
      })} />
      <main id="main-content" tabIndex={-1}>
        <ScrollStage phone="pinned" stops={stops} fallback={<StaticCrystal accent="#1677FF" className="inset-x-0 bottom-4 top-20" />}>
          <header data-stop="" className={`stage-chapter pb-14 pt-4 md:flex md:min-h-[100svh] md:items-center md:py-28 ${edge}`}>
            <div className="w-full md:w-[52%]">
              <h1 className={`${title} text-[clamp(3rem,8vw,8.4rem)] text-[var(--pure-white)]`}>Services</h1>
              <p className="mt-6 max-w-[44ch] text-pretty text-lg leading-8 text-[#b7c1d2]">ONEXA specializes in AI orchestration, intelligent automation and custom software engineering. The services overlap, and most projects use two or three. Start with the one that sounds like your problem.</p>
              <nav aria-label="Services on this page" className="mt-7">
                <ul className="grid gap-x-8 sm:grid-cols-2">{serviceList.map(({ slug, name }) => <li key={slug}><a href={`#${slug}`} className="inline-flex min-h-11 items-center text-[var(--metallic-silver)] underline decoration-transparent underline-offset-[6px] transition-colors hover:text-[var(--pure-white)] hover:decoration-[var(--cyan-blue)] md:min-h-9">{name}</a></li>)}</ul>
              </nav>
            </div>
          </header>

          {serviceList.map(({ slug, name, line }, i) => {
            const { proof, problems } = servicePages[slug];
            const project = projects.find((item) => item.slug === proof.slug)!;
            return (
              <Chapter key={slug} id={slug} side={i % 2 ? "left" : "right"} tall={false} labelledBy={`${slug}-name`}>
                <h2 id={`${slug}-name`} className="text-balance text-[clamp(2.2rem,4.4vw,4.6rem)] font-medium leading-[1] tracking-[-.042em] text-[var(--pure-white)]"><Link href={`/services/${slug}`}>{name}</Link></h2>
                <p className="mt-5 max-w-[36ch] text-pretty text-lg leading-8 text-[var(--metallic-silver)]">{line}</p>
                <p className="mt-3 max-w-[48ch] text-pretty leading-7 text-[#aab5c7]">{problems.items[0]}.</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                  <Link href={`/services/${slug}`} className="button button-secondary" aria-label={`Explore ${name}`}>Explore service<span aria-hidden="true">→</span></Link>
                  <span className="text-[15px] text-[#aab5c7]">Seen in <Link href={`/projects/${proof.slug}`} className="inline-flex min-h-11 items-center text-[var(--metallic-silver)] underline decoration-white/30 underline-offset-4 hover:decoration-current">{project.name}</Link></span>
                </div>
              </Chapter>
            );
          })}
        </ScrollStage>

        <div className={edge}>
          <Section name="Not sure which one?">
            <Pairs items={[
              ["“We know AI could help, but not where.”", "Start with Forward Deployed AI Engineering. We look for the right step together, on a real case."],
              ["“The AI answers, and then someone copies it.”", "Start with AI Orchestration. The answer should reach the next step by itself, after a check."],
              ["“Every request is different.”", "Start with AI Agents."],
              ["“We type the same things twice.”", "Start with Business Process Automation. The process probably needs a new shape, not a faster keyboard."],
              ["“Someone has to read all of this.”", "Start with AI Automation. Reading and sorting is what language models do well."],
              ["“Our tools do not talk to each other.”", "Start with Workflow Automation."],
              ["“No product does it our way.”", "Start with Custom Software Development, or CRM Development if it is about customers."],
              ["“We want AI in what we already have.”", "Start with AI Integration."],
              ["“We cannot see where we stand.”", "Start with Business Intelligence."],
            ]} />
            <p className="mt-8 max-w-[60ch] text-pretty leading-7 text-[#b7c1d2]">We also design and build websites and interactive experiences, including this one.</p>
            <a href="/#services" className={`${textLink} mt-1`}>See them on the home page</a>
          </Section>
        </div>
      </main>
      <PageEnd name="Describe it in your own words." text="You do not have to know which service you need. Tell us what takes too long, and we will work out the rest together." subject="Project inquiry" />
    </>
  );
}
