import Link from "next/link";
import { edge, JsonLd, PageEnd, Pairs, Section, textLink, title } from "../_components/pages/parts";
import { serviceList } from "../_components/pages/serviceList";
import { servicePages } from "../_components/pages/services";
import { projects } from "../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../siteInfo";

const description = "Services from ONEXA: Forward Deployed AI Engineering, AI orchestration, intelligent automation, AI agents, custom software engineering, CRM and AI integration.";
export const metadata = pageMetadata({ path: "/services", title: "Services: AI Orchestration, Automation and Software", description });

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Services", path: "/services" }], organizationNode, {
        "@type": "CollectionPage", "@id": `${SITE_URL}/services#page`, url: `${SITE_URL}/services`, name: "Services by ONEXA", description, publisher: organization,
        mainEntity: { "@type": "ItemList", itemListElement: serviceList.map(({ slug, name }, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/services/${slug}`, name })) },
      })} />
      <main id="main-content" tabIndex={-1} className={edge}>
        <header className="pb-12 pt-[132px] lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16 lg:pb-20 lg:pt-[168px]">
          <h1 className={`${title} text-[clamp(2.9rem,8vw,8rem)] text-[var(--pure-white)]`}>Services</h1>
          <p className="mt-6 max-w-[46ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:mb-2">ONEXA specializes in AI orchestration, intelligent automation and custom software engineering. The services overlap, and most projects use two or three. Start with the one that sounds like your problem.</p>
        </header>

        <ul>
          {serviceList.map(({ slug, name, line }) => {
            const { proof } = servicePages[slug];
            const project = projects.find((item) => item.slug === proof.slug)!;
            return (
              <li key={slug} className="group relative border-t border-white/12 py-8 last:border-b lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16 lg:py-11">
                <h2 className="text-[clamp(1.8rem,4.1vw,4rem)] font-medium leading-[1.02] tracking-[-.04em] text-[var(--metallic-silver)] transition-colors duration-300 group-hover:text-[var(--pure-white)]">
                  <Link href={`/services/${slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[var(--cyan-blue)]">{name}</Link>
                </h2>
                <div className="mt-4 flex items-start justify-between gap-8 lg:mt-1.5">
                  <div>
                    <p className="max-w-[40ch] text-pretty text-base leading-7 text-[#b7c1d2] lg:text-[17px]">{line}</p>
                    <p className="mt-1 text-sm leading-6 text-[#aab5c7]">Seen in <Link href={`/projects/${proof.slug}`} className="relative z-10 inline-flex min-h-11 items-center text-[var(--metallic-silver)] underline decoration-white/30 underline-offset-4 hover:decoration-current">{project.name}</Link></p>
                  </div>
                  <span aria-hidden="true" className="text-2xl leading-7 text-[var(--cool-steel)] transition-[transform,color] duration-300 group-hover:translate-x-1.5 group-hover:text-[var(--pure-white)]">→</span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="pt-16 lg:pt-28">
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
