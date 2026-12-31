import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles } from "../../_components/pages/articles";
import { copy, edge, JsonLd, PageEnd, Section, textLink, title } from "../../_components/pages/parts";
import { serviceBySlug } from "../../_components/pages/serviceList";
import { projects } from "../../_components/projects/projectsData";
import { organization, organizationNode, pageMetadata, pageStructuredData, SITE_URL } from "../../siteInfo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return articles.find((article) => article.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const article = await find(props);
  if (!article) return {};
  const page = pageMetadata({ path: `/articles/${article.slug}`, title: article.title, description: article.description });
  return { ...page, openGraph: { ...page.openGraph, type: "article", publishedTime: article.published } };
}

export default async function ArticlePage(props: Props) {
  const article = await find(props);
  if (!article) notFound();
  const path = `/articles/${article.slug}`;
  const day = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(article.published));

  return (
    <>
      <JsonLd data={pageStructuredData([{ name: article.heading, path }], organizationNode, {
        "@type": "Article", "@id": `${SITE_URL}${path}#article`, headline: article.heading, description: article.description, url: SITE_URL + path, mainEntityOfPage: SITE_URL + path,
        image: `${SITE_URL}/opengraph-image.jpg`, datePublished: article.published, dateModified: article.published, inLanguage: "en", author: organization, publisher: organization,
        mentions: article.projects.map((slug) => ({ "@id": `${SITE_URL}/projects/${slug}#project` })),
      })} />
      <main id="main-content" tabIndex={-1} className={edge}>
        <article className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-16">
          <header className="pb-10 pt-[132px] lg:col-span-2 lg:pb-20 lg:pt-[168px]">
            <h1 className={`${title} max-w-[16ch] text-[clamp(2.5rem,6.4vw,6.2rem)] text-[var(--pure-white)]`}>{article.heading}</h1>
            <p className="mt-7 max-w-[54ch] text-pretty text-lg leading-8 text-[#b7c1d2] lg:ml-[calc((100%+4rem)/3)] lg:mt-12 lg:text-xl lg:leading-9">{article.lede}</p>
          </header>
          <p className="border-t border-white/12 pt-5 text-[15px] leading-7 text-[#aab5c7]">By <Link href="/about" className="text-[var(--metallic-silver)] underline decoration-white/30 underline-offset-4 hover:decoration-current">ONEXA</Link><br /><time dateTime={article.published}>{day}</time></p>
          <div className={`mt-6 space-y-5 border-white/12 pb-16 lg:mt-0 lg:border-t lg:pb-24 lg:pt-4 ${copy}`}>{article.body}</div>
        </article>
        <Section name="Where to go next">
          <div className="flex flex-col items-start">
            {article.projects.map((slug) => <Link key={slug} href={`/projects/${slug}`} className={textLink}>Case study: {projects.find((project) => project.slug === slug)!.name}</Link>)}
            {article.services.map((slug) => <Link key={slug} href={`/services/${slug}`} className={textLink}>Service: {serviceBySlug(slug).name}</Link>)}
          </div>
        </Section>
      </main>
      <PageEnd name="What must your system never get wrong?" text="Tell us what a model would read or write for you, and which mistake would cost the most. We design the checks around that." subject="Project inquiry" />
    </>
  );
}
