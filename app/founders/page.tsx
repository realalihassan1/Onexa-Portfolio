import Link from "next/link";
import { company, founders } from "../company";
import { edge, JsonLd, PageEnd, Prose, Section, textLink, title } from "../_components/pages/parts";
import Chapter from "../_components/pages/stage/Chapter";
import type { Stop } from "../_components/pages/stage/exhibits";
import ScrollStage from "../_components/pages/stage/ScrollStage";
import { organization, organizationNode, pageMetadata, pageStructuredData, personNodes, SITE_URL } from "../siteInfo";

const description = "Meet the founding partners of ONEXA in Lahore, Pakistan: Ali Hassan, Founder & CEO, and Hamza Adeel, Co-Founder & CEO. What each of them works on.";
export const metadata = pageMetadata({ path: "/founders", title: "Founders: Ali Hassan and Hamza Adeel", description });

/**
 * Both founders share one object: A and H are symmetrical letters, so what reads AH from the front reads HA
 * from behind. It faces the reader as Ali Hassan's initials, then turns round to Hamza Adeel's.
 */
const stops: Stop[] = [
  { exhibit: "monogram", at: [0.06, 0.2], size: 0.86, turn: -0.62 },
  { exhibit: "monogram", at: [0.5, 0.02], size: 0.68, turn: -0.2 },
  { exhibit: "monogram", at: [-0.52, 0.02], size: 0.68, turn: Math.PI + 0.2 },
];

const link = "text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]";

export default function FoundersPage() {
  return (
    <>
      <JsonLd data={pageStructuredData([{ name: "Founders", path: "/founders" }], organizationNode, ...personNodes, {
        "@type": "WebPage", "@id": `${SITE_URL}/founders#page`, url: `${SITE_URL}/founders`, name: "The founders of ONEXA", description, publisher: organization,
        about: personNodes.map((person) => ({ "@id": person["@id"] })),
      })} />
      <main id="main-content" tabIndex={-1}>
        <ScrollStage phone="pinned" stops={stops} fallback={["AH", "AH", "HA"].map((initials, i) => <span key={i} className="flex h-full items-center justify-center pt-16 text-[28vmin] font-medium tracking-[-.06em] text-[#a8c7ec] md:pt-0">{initials}</span>)}>
          <header data-stop="" className={`pb-12 pt-4 md:flex md:min-h-[100svh] md:items-end md:pb-[9svh] md:pt-0 ${edge}`}>
            <div className="w-full md:flex md:items-end md:justify-between md:gap-12">
              <h1 className={`${title} max-w-[9ch] text-[clamp(2.8rem,6.6vw,7rem)] text-[var(--pure-white)]`}>The founders of ONEXA</h1>
              <p className="mt-5 max-w-[42ch] text-pretty text-lg leading-8 text-[#b7c1d2] md:mb-2 md:mt-0">ONEXA started in {company.city} in {company.founded}. It is founded and led by its founding partners, Ali Hassan and Hamza Adeel.</p>
            </div>
          </header>

          {founders.map((founder, i) => (
            <Chapter key={founder.id} id={founder.id} side={i % 2 ? "right" : "left"} labelledBy={`${founder.id}-name`}>
              {founder.photo && (
                // eslint-disable-next-line @next/next/no-img-element -- files are supplied ready-sized
                <img src={founder.photo} alt={`${founder.name}, ${founder.role} of ONEXA`} width={1200} height={1500} loading="lazy" decoding="async" className="mb-8 aspect-[4/5] w-[min(100%,300px)] rounded-[3px] object-cover" />
              )}
              <h2 id={`${founder.id}-name`} className={`${title} text-[clamp(2.9rem,6.4vw,6.8rem)] text-[var(--pure-white)]`}>{founder.name}</h2>
              <p className="mt-4 text-xl text-[#a8c7ec]">{founder.role}</p>
              <div className="mt-6 max-w-[56ch] space-y-4 text-pretty leading-7 text-[#b7c1d2] lg:text-[17px]">{founder.biography.map((text) => <p key={text}>{text}</p>)}</div>
              <ul aria-label={`What ${founder.name} works on`} className="mt-7 flex max-w-[52ch] flex-wrap gap-x-7 gap-y-1.5 font-medium text-[var(--metallic-silver)]">{founder.focus.map((item) => <li key={item}>{item}</li>)}</ul>
              <p className="mt-5"><a href={founder.linkedin} target="_blank" rel="noopener noreferrer" className={`${textLink} gap-2`}>{founder.name} on LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></p>
            </Chapter>
          ))}
        </ScrollStage>

        <div className={`relative bg-[var(--midnight-black)] ${edge}`}>
        <Section name="The company they lead">
          <Prose>
            <p>{company.positioning} You can read <Link href="/services/forward-deployed-ai-engineering" className={link}>what forward deployed means</Link>, or go straight to the software: <Link href="/projects/momentum-international" className={link}>Momentum International</Link>, <Link href="/projects/cuibex-crm" className={link}>CUIBEX CRM</Link> and <Link href="/projects/alaya-eye-care" className={link}>Alaya Eye Care</Link>.</p>
          </Prose>
          <div className="mt-4 flex flex-wrap gap-x-8"><Link href="/about" className={textLink}>About ONEXA</Link><a href={company.linkedin} target="_blank" rel="noopener noreferrer" className={`${textLink} gap-2`}>ONEXA on LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></div>
        </Section>
        </div>
      </main>
      <PageEnd name="Talk to us about your process." text="Describe one task your business repeats, and what makes it slow. That is enough to begin." subject="Project inquiry" />
    </>
  );
}
