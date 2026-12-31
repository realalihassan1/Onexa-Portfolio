import Link from "next/link";
import { company, founders, type Founder } from "../company";
import { edge, JsonLd, PageEnd, Prose, Section, textLink, title } from "../_components/pages/parts";
import { organization, organizationNode, pageMetadata, pageStructuredData, personNodes, SITE_URL } from "../siteInfo";

const description = "Meet the founding partners of ONEXA in Lahore, Pakistan: Ali Hassan, Founder & CEO, and Hamza Adeel, Co-Founder & CEO. What each of them works on.";
export const metadata = pageMetadata({ path: "/founders", title: "Founders: Ali Hassan and Hamza Adeel", description });

/** The photograph, or the initials cut large into the same frame until there is one. */
function Portrait({ founder }: { founder: Founder }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-[#0d1624] [container-type:inline-size]">
      {founder.photo
        // eslint-disable-next-line @next/next/no-img-element -- files are supplied ready-sized
        ? <img src={founder.photo} alt={`${founder.name}, ${founder.role} of ONEXA`} width={1200} height={1500} fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
        : <span aria-hidden="true" className="absolute -bottom-[.13em] left-1/2 -translate-x-[52.5%] whitespace-nowrap text-[68cqw] font-medium leading-none tracking-[-.075em] text-[#a8c7ec]">{founder.initials}</span>}
    </div>
  );
}

const link = "text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]";

export default function FoundersPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Founders", path: "/founders" }], organizationNode, ...personNodes, {
        "@type": "WebPage", "@id": `${SITE_URL}/founders#page`, url: `${SITE_URL}/founders`, name: "The founders of ONEXA", description, publisher: organization,
        about: personNodes.map((person) => ({ "@id": person["@id"] })),
      })} />
      <main id="main-content" tabIndex={-1} className={edge}>
        <header className="pb-12 pt-[132px] lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16 lg:pb-20 lg:pt-[168px]">
          <h1 className={`${title} max-w-[10ch] text-[clamp(2.9rem,8vw,8rem)] text-[var(--pure-white)]`}>The founders of ONEXA</h1>
          <p className="mt-6 max-w-[44ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:mb-2">ONEXA started in {company.city} in {company.founded}. It is founded and led by its founding partners, Ali Hassan and Hamza Adeel.</p>
        </header>

        {/* On wide screens both columns share their rows, so names, texts and lists line up. */}
        <div className="grid gap-20 pb-16 md:grid-cols-2 md:grid-rows-[repeat(5,auto)] md:gap-x-8 md:gap-y-0 lg:gap-x-16 lg:pb-28">
          {founders.map((founder) => (
            <article key={founder.id} id={founder.id} aria-labelledby={`${founder.id}-name`} className="scroll-mt-24 md:row-span-5 md:grid md:grid-rows-subgrid">
              <Portrait founder={founder} />
              <div className="mt-7">
                <h2 id={`${founder.id}-name`} className="text-[clamp(2rem,3.8vw,3.8rem)] font-medium leading-none tracking-[-.04em] text-[var(--pure-white)]">{founder.name}</h2>
                <p className="mt-3 text-lg text-[#a8c7ec]">{founder.role}</p>
              </div>
              <div className="mt-6 max-w-[58ch] space-y-4 text-pretty leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8">{founder.biography.map((text) => <p key={text}>{text}</p>)}</div>
              <ul aria-label={`What ${founder.name} works on`} className="mt-8 border-t border-white/12">{founder.focus.map((item) => <li key={item} className="border-b border-white/12 py-3.5 text-[var(--metallic-silver)]">{item}</li>)}</ul>
              <p className="mt-5"><a href={founder.linkedin} target="_blank" rel="noopener noreferrer" className={`${textLink} gap-2`}>{founder.name} on LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></p>
            </article>
          ))}
        </div>

        <Section name="The company they lead">
          <Prose>
            <p>{company.positioning} You can read <Link href="/services/forward-deployed-ai-engineering" className={link}>what forward deployed means</Link>, or go straight to the software: <Link href="/projects/momentum-international" className={link}>Momentum International</Link>, <Link href="/projects/cuibex-crm" className={link}>CUIBEX CRM</Link> and <Link href="/projects/alaya-eye-care" className={link}>Alaya Eye Care</Link>.</p>
          </Prose>
          <div className="mt-4 flex flex-wrap gap-x-8"><Link href="/about" className={textLink}>About ONEXA</Link><a href={company.linkedin} target="_blank" rel="noopener noreferrer" className={`${textLink} gap-2`}>ONEXA on LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></div>
        </Section>
      </main>
      <PageEnd name="Talk to us about your process." text="Describe one task your business repeats, and what makes it slow. That is enough to begin." subject="Project inquiry" />
    </>
  );
}
