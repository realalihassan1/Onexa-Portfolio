import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles } from "../../_components/pages/articles";
import { grounds } from "../../_components/pages/grounds";
import { Breadcrumbs, edge, JsonLd, large, onGround, PageEnd, Pairs, Picture, Points, Prose, Section, textLink, title } from "../../_components/pages/parts";
import Chapter from "../../_components/pages/stage/Chapter";
import { serviceExhibits } from "../../_components/pages/stage/exhibits";
import ScrollStage from "../../_components/pages/stage/ScrollStage";
import { serviceBySlug, serviceList } from "../../_components/pages/serviceList";
import { servicePages, type Example } from "../../_components/pages/services";
import StaticCrystal from "../../_components/StaticCrystal";
import { projects } from "../../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../../siteInfo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => serviceList.map(({ slug }) => ({ slug }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return Object.hasOwn(servicePages, slug) ? { page: servicePages[slug], service: serviceBySlug(slug), path: `/services/${slug}` } : null;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props);
  return found ? pageMetadata({ path: found.path, title: found.page.title, description: found.page.description }) : {};
}

const cell = "text-pretty leading-7";

/** The worked example, laid out by what it shows. */
function Worked({ example }: { example: Example }) {
  const intro = <p className="max-w-[60ch] text-pretty leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8">{example.intro}</p>;
  const frame = "mt-10 lg:mt-14";
  switch (example.kind) {
    case "roles":
      return <>{intro}<div className={`${frame} grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-14`}>{example.columns.map(([name, items]) => <div key={name} className="border-t-2 border-white/40 pt-5"><h3 className="text-2xl font-medium tracking-[-.025em] text-[var(--pure-white)]">{name}</h3><ul className="mt-4 space-y-3">{items.map((item) => <li key={item} className={`${cell} text-[#b7c1d2]`}>{item}</li>)}</ul></div>)}</div></>;
    case "compare":
      return <>{intro}<table className={`${frame} w-full table-fixed text-left`}>
        <thead><tr>{example.heads.map((head, i) => <th key={head} scope="col" className={`pb-4 pr-5 text-xl font-medium tracking-[-.02em] lg:text-2xl ${i ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)]"}`}>{head}</th>)}</tr></thead>
        <tbody>{example.rows.map(([before, after]) => <tr key={before} className="border-t border-white/12"><td className={`${cell} py-5 pr-5 align-top text-[#9aa6ba] lg:text-lg`}>{before}</td><td className={`${cell} py-5 align-top text-[var(--pure-white)] lg:text-lg`}>{after}</td></tr>)}</tbody>
      </table></>;
    case "chain":
      return <>{intro}<ol className={`${frame} lg:grid lg:grid-cols-7`}>{example.steps.map(([name, text]) => {
        const waits = name === "Approve";
        return <li key={name} className="relative border-l border-white/25 pb-9 pl-7 last:pb-0 lg:border-l-0 lg:border-t lg:pb-0 lg:pl-0 lg:pr-5 lg:pt-8">
          <span aria-hidden="true" className={`absolute -left-[6px] top-1.5 h-[11px] w-[11px] rounded-full lg:-top-[6px] lg:left-0 ${waits ? "bg-[var(--midnight-black)] ring-2 ring-[var(--cyan-blue)]" : "bg-[var(--metallic-silver)]"}`} />
          <h3 className="text-lg font-medium tracking-[-.015em] text-[var(--pure-white)]">{name}</h3><p className="mt-1.5 max-w-[34ch] text-pretty text-[15px] leading-6 text-[#b7c1d2]">{text}</p>{waits && <p className="mt-2 text-sm text-[#6cc6ff]">Waits for a person</p>}
        </li>;
      })}</ol></>;
    case "questions":
      return <>{intro}<ul className={`${frame} grid gap-x-14 gap-y-10 md:grid-cols-2 lg:gap-y-16`}>{example.items.map(([name, text]) => <li key={name}><h3 className="max-w-[20ch] text-balance text-[clamp(1.4rem,2.2vw,2rem)] font-medium leading-[1.1] tracking-[-.03em] text-[var(--pure-white)]">{name}</h3><p className={`${cell} mt-3 max-w-[48ch] text-[#b7c1d2]`}>{text}</p></li>)}</ul></>;
    case "record":
      return <>{intro}<div className={`${frame} rounded-[3px] bg-[var(--metallic-silver)] px-5 py-6 text-[#101725] sm:px-10 sm:py-9 lg:px-14 lg:py-12`}><table className="w-full text-left">
        <caption className="pb-5 text-left text-[clamp(1.5rem,2.6vw,2.4rem)] font-medium leading-tight tracking-[-.03em]">{example.title}</caption>
        <thead className="sr-only"><tr><th scope="col">Field</th><th scope="col">Value</th><th scope="col">Source</th></tr></thead>
        <tbody>{example.rows.map(([name, value, source]) => <tr key={name} className="block border-t border-[#101725]/15 py-3 sm:table-row sm:py-0"><th scope="row" className="block font-normal text-[#4b5870] sm:table-cell sm:py-3.5 sm:pr-6">{name}</th><td className="block font-medium sm:table-cell sm:py-3.5 sm:pr-6">{value}</td><td className="block text-[15px] text-[#4b5870] sm:table-cell sm:py-3.5 sm:text-right">{source}</td></tr>)}</tbody>
      </table></div></>;
  }
}

export default async function ServicePage(props: Props) {
  const found = await find(props);
  if (!found) notFound();
  const { page, service, path } = found;
  const project = (slug: string) => projects.find((item) => item.slug === slug)!;
  const shown = project(page.proof.slug);
  const other = serviceBySlug(page.instead.slug);

  return (
    <>
      <JsonLd data={pageStructuredData(
        [{ name: "Services", path: "/services" }, { name: service.name, path }],
        organizationNode,
        { "@type": "Service", "@id": `${SITE_URL}${path}#service`, name: service.name, serviceType: service.name, url: SITE_URL + path, description: page.description, provider: organization },
      )} />
      <main id="main-content" tabIndex={-1}>
        <ScrollStage phone="opening" stops={[
          { exhibit: serviceExhibits[service.slug], at: [0.52, 0], size: 0.8 },
          { exhibit: serviceExhibits[service.slug], at: [-0.52, 0], size: 0.72, turn: 0.9 },
          { exhibit: serviceExhibits[service.slug], at: [0.54, 0], size: 0.72, turn: 2.1 },
        ]} fallback={<StaticCrystal accent="#1677FF" className="inset-x-0 bottom-4 top-20" />}>
          <header data-stop="" className={`pb-14 md:flex md:min-h-[100svh] md:flex-col md:pb-20 md:pt-[104px] ${edge}`}>
            <Breadcrumbs parent={{ name: "Services", path: "/services" }} name={service.name} />
            <div className="mt-4 md:my-auto md:w-[52%]">
              <h1 className={`${title} text-[clamp(2.7rem,6.2vw,6.6rem)] text-[var(--pure-white)]`}>{service.name}</h1>
              <p className="mt-6 max-w-[34ch] text-pretty text-lg leading-[1.55] text-[#b7c1d2] lg:mt-8 lg:text-[1.4rem]">{page.lede}</p>
            </div>
          </header>
          <Chapter side="right" tall={false} labelledBy="involves-title"><h2 id="involves-title" className={large}>What it involves</h2><div className="mt-6"><Prose>{page.about.map((text) => <p key={text}>{text}</p>)}</Prose></div></Chapter>
          <Chapter tall={false} labelledBy="problems-title"><h2 id="problems-title" className={`${large} mb-8`}>{page.problems.name}</h2><Points items={page.problems.items} /></Chapter>
        </ScrollStage>

        <div className={edge}>
          <Section name={page.example.name} wide><Worked example={page.example} /></Section>
        </div>

        <section aria-labelledby="proof-title" style={onGround(grounds[shown.id])} className={`group relative overflow-clip pt-12 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:pt-24 ${edge}`}>
          <div className="pb-10 lg:pb-24">
            <p className="text-sm text-[var(--soft)]">A project that shows it</p>
            <h2 id="proof-title" className="mt-4 max-w-[12ch] text-balance text-[clamp(2.1rem,4vw,4rem)] font-medium leading-[.98] tracking-[-.04em]"><Link href={`/projects/${shown.slug}`} className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-current">{shown.name}</Link></h2>
            <p className="mt-5 max-w-[38ch] text-pretty leading-7 text-[var(--soft)] lg:text-[17px]">{page.proof.line}</p>
            <p aria-hidden="true" className="mt-6 inline-flex items-center gap-2.5 border-b border-[var(--line)] pb-1 font-medium">Read the case study<span className="transition-transform duration-300 group-hover:translate-x-1">→</span></p>
          </div>
          <div className="screen-arrive self-end"><Picture shot={page.proof.shot} className=" rounded-t-[3px] shadow-[0_0_44px_-12px_rgb(0_0_0/.45)]" /></div>
        </section>

        <div className={edge}>
          <Section name="What you receive" className="!border-t-0"><Pairs items={page.delivers} /></Section>
          <Section name="How we build it"><Pairs items={page.approach} /></Section>
          <Section name={page.uses.name} wide>
            <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">{page.uses.items.map(([name, text]) => <li key={name} className="border-t border-white/25 pt-5"><h3 className="text-balance text-lg font-medium leading-6 tracking-[-.015em] text-[var(--pure-white)]">{name}</h3><p className="mt-2 max-w-[34ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></li>)}</ul>
          </Section>
          <Section name="Also seen in">
            <ul className="border-t border-white/12">
              {page.more.map(([slug, line]) => <li key={slug} className="group relative border-b border-white/12 py-5"><Link href={`/projects/${slug}`} className="flex items-baseline justify-between gap-6 text-lg font-medium text-[var(--pure-white)] after:absolute after:inset-0">{project(slug).name}<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></Link><p className="mt-1 max-w-[60ch] text-pretty leading-7 text-[#b7c1d2]">{line}</p></li>)}
            </ul>
            <p className="mt-8 leading-7 text-[#b7c1d2]">{page.instead.text} <Link href={`/services/${other.slug}`} className="text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]">{other.name}</Link> may be the better start.</p>
            {articles.filter((article) => article.services.includes(service.slug)).map((article) => <p key={article.slug} className="mt-2"><Link href={`/articles/${article.slug}`} className={textLink}>Article: {article.heading}</Link></p>)}
          </Section>
        </div>
        <PageEnd {...page.contact} subject={`${service.name} inquiry`} />
      </main>
    </>
  );
}
