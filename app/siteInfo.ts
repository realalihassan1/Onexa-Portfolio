import type { Metadata } from "next";
import { company, founders } from "./company";
import { projects } from "./_components/projects/projectsData";
import { services } from "./_components/servicesData";

/** The one official address. Every canonical link, the sitemap and the structured data use it. */
export const SITE_URL = "https://onexa1.com";
export const SITE_TITLE = "ONEXA — Forward Deployed AI Engineering Company";
export const SITE_DESCRIPTION = `${company.positioning} Based in ${company.place}.`;
/** Shown when a page is shared. A page with its own values must include these, as they are not merged. */
export const openGraph = { title: SITE_TITLE, description: SITE_DESCRIPTION, siteName: "ONEXA", type: "website", locale: "en_US" } as const;

export const CONTACT_EMAIL = company.email;
const DEFAULT_IMAGE = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "ONEXA: Build around you." };

type Page = { path: string; title: string; description: string; image?: { url: string; alt: string } };

/** Title, description, canonical address and share card of one page. */
export function pageMetadata({ path, title, description, image }: Page): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraph, title: `${title} | ONEXA`, description, url: path, images: [image ? { ...DEFAULT_IMAGE, ...image } : DEFAULT_IMAGE] },
  };
}

export const organization = { "@id": `${SITE_URL}/#organization` };

/** The founding partners. The same @id stands for the same person on every page. */
export const personNodes = founders.map((founder) => ({
  "@type": "Person",
  "@id": `${SITE_URL}/founders#${founder.id}`,
  name: founder.name,
  jobTitle: founder.role,
  description: founder.summary,
  url: `${SITE_URL}/founders#${founder.id}`,
  sameAs: [founder.linkedin],
  knowsAbout: founder.focus,
  worksFor: organization,
}));

/** The company itself, as described on the home, About and Founders pages. */
export const organizationNode = {
  "@type": "Organization",
  ...organization,
  name: "ONEXA",
  url: `${SITE_URL}/`,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.png`, width: 512, height: 512 },
  slogan: "One Vision. Next Generation.",
  description: company.positioning,
  email: CONTACT_EMAIL,
  contactPoint: { "@type": "ContactPoint", contactType: "sales", email: CONTACT_EMAIL, availableLanguage: "en" },
  foundingDate: company.founded,
  founder: founders.map(({ id, name, linkedin }) => ({ "@type": "Person", "@id": `${SITE_URL}/founders#${id}`, name, sameAs: [linkedin] })),
  address: { "@type": "PostalAddress", addressLocality: company.city, addressCountry: "PK" },
  sameAs: [company.linkedin],
  knowsAbout: ["Forward Deployed AI Engineering", "AI orchestration", "Intelligent automation", "AI agents", "Custom software engineering", "Workflow automation", "AI integration"],
};

/** A page's own structured data, with the trail that leads to it. `trail` is every page after Home, this one last. */
export function pageStructuredData(trail: { name: string; path: string }[], ...nodes: object[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...nodes,
      {
        "@type": "BreadcrumbList",
        itemListElement: [{ name: "Home", path: "/" }, ...trail].map(({ name, path }, i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + path })),
      },
    ],
  };
}

/**
 * What the home page says about the company, for search engines and AI assistants.
 * Only facts shown on the site belong here.
 */
export const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    organizationNode,
    ...personNodes,
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "ONEXA",
      url: `${SITE_URL}/`,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: organization,
    },
    ...services.map((service) => ({
      "@type": "Service",
      name: service.title,
      description: `${service.summary} ${service.detail}`,
      provider: organization,
    })),
    {
      "@type": "ItemList",
      name: "Projects developed by ONEXA",
      itemListElement: projects.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: { "@type": "CreativeWork", name: project.name, url: `${SITE_URL}/projects/${project.slug}`, genre: project.category, description: project.introduction, keywords: project.technologies.join(", "), creator: organization },
      })),
    },
  ],
};
