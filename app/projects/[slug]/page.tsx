import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles } from "../../_components/pages/articles";
import { cases } from "../../_components/pages/cases";
import { grounds } from "../../_components/pages/grounds";
import { Breadcrumbs, edge, JsonLd, onGround, PageEnd, Pairs, Picture, Points, Section, textLink, title } from "../../_components/pages/parts";
import Flow from "../../_components/pages/stage/Flow";
import Tilt from "../../_components/pages/stage/Tilt";
import { thumbnail } from "../../_components/pages/wall";
import { serviceBySlug } from "../../_components/pages/serviceList";
import { projectMedia } from "../../_components/projects/projectMedia";
import ProjectMotif from "../../_components/projects/ProjectMotif";
import { projects } from "../../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../../siteInfo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  const study = Object.hasOwn(cases, slug) ? cases[slug] : undefined;
  return project && study ? { project, study, path: `/projects/${slug}`, image: `/og/${slug}.jpg` } : null;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props);
  if (!found) return {};
  const { study, project, path, image } = found;
  return pageMetadata({ path, title: study.title, description: study.description, image: { url: image, alt: `${project.name}, a project by ONEXA` } });
}

export default async function ProjectPage(props: Props) {
  const found = await find(props);
  if (!found) notFound();
  const { study, project, path, image } = found;
  const link = project.links[0], slug = project.slug;

  return (
    <>
      <JsonLd data={pageStructuredData(
        [{ name: "Projects", path: "/projects" }, { name: project.name, path }],
        organizationNode,
        {
          "@type": study.application ? "SoftwareApplication" : "CreativeWork",
          "@id": `${SITE_URL}${path}#project`,
          name: project.name,
          url: SITE_URL + path,
          description: study.description,
          image: SITE_URL + image,
          ...(study.application && { applicationCategory: study.application }),
          keywords: study.technologies.map(([name]) => name).join(", "),
          creator: organization,
        },
      )} />
      <main id="main-content" tabIndex={-1}>
        <header style={onGround(grounds[project.id])} className={`${edge} pt-[104px] lg:pt-[124px] ${study.below ? "" : "pb-12 lg:pb-20"}`}>
          <Breadcrumbs parent={{ name: "Projects", path: "/projects" }} name={project.name} />
          <div className={study.below ? "" : "lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-16"}>
            <div className={study.below ? "pb-10 pt-8 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end lg:gap-16 lg:pb-16 lg:pt-14" : "py-8 lg:py-14"}>
              <h1 className={`${title} text-[clamp(2.7rem,7.2vw,7rem)]`}>{project.name}</h1>
              <p className="mt-6 max-w-[36ch] text-pretty text-lg leading-[1.55] text-[var(--soft)] lg:text-[1.4rem]">{study.lede}</p>
            </div>
            <Tilt className={study.below ? "" : "lg:pb-8"}>{study.opening}</Tilt>
          </div>
        </header>

        <div className={edge}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-7 py-10 lg:grid-cols-4 lg:py-14">
            {study.facts.map(([name, text]) => <div key={name}><dt className="text-sm text-[#aab5c7]">{name}</dt><dd className="mt-1 text-pretty leading-6 text-[var(--pure-white)]">{text}</dd></div>)}
          </dl>
          {study.flow && <Flow {...study.flow} />}
          {study.body}
          <Section name={study.application ? "Built with" : "Designed around"}>
            <Pairs items={study.technologies} />
            {link && <a href={link.href} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-2 text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]">Visit {link.label}<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a>}
          </Section>
          <Section name="Limits and scope"><Points items={study.limits} /></Section>
          <Section name="Services behind this project">
            <ul className="border-t border-white/12">
              {study.services.map((slug) => {
                const service = serviceBySlug(slug);
                return <li key={slug} className="group relative border-b border-white/12 py-5"><Link href={`/services/${slug}`} className="flex items-baseline justify-between gap-6 text-lg font-medium text-[var(--pure-white)] after:absolute after:inset-0">{service.name}<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></Link><p className="mt-1 max-w-[60ch] text-pretty leading-7 text-[#b7c1d2]">{service.line}</p></li>;
              })}
            </ul>
            {articles.filter((article) => article.projects.includes(slug)).map((article) => <Link key={article.slug} href={`/articles/${article.slug}`} className={`${textLink} mt-5`}>Article: {article.heading}</Link>)}
          </Section>
        </div>

        <nav aria-label="Related projects" className="grid md:grid-cols-2">
          {study.related.map((slug) => {
            const other = projects.find((item) => item.slug === slug)!;
            return (
              <Link key={slug} href={`/projects/${slug}`} style={onGround(grounds[other.id])} className="group flex flex-col justify-between overflow-clip focus-visible:-outline-offset-4 md:min-h-[80svh]">
                <span className={`block py-9 lg:py-14 ${edge}`}>
                  <span className="block max-w-[12ch] text-balance text-[clamp(2.1rem,4.6vw,4.6rem)] font-medium leading-none tracking-[-.042em]">{other.name}</span>
                  <span className="mt-4 block max-w-[40ch] text-pretty leading-7 text-[var(--soft)]">{cases[slug].lede}</span>
                  <span className="mt-5 inline-flex items-center gap-2.5 border-b border-[var(--line)] pb-1 font-medium">Next case study<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></span>
                </span>
                {thumbnail(slug)
                  ? <span className="screen-arrive ml-5 block sm:ml-8 lg:ml-[5vw]"><Picture shot={{ src: projectMedia[other.media.main]!.src, size: [1600, 1000], alt: "" }} className="aspect-[16/9] rounded-tl-[3px] object-cover object-top" /></span>
                  : <ProjectMotif index={8} className="screen-arrive mx-auto h-[38svh] pb-8" />}
              </Link>
            );
          })}
        </nav>
        <PageEnd {...study.contact} subject={`A project like ${project.name}`} />
      </main>
    </>
  );
}
