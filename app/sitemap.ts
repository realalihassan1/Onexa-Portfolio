import type { MetadataRoute } from "next";
import { articles } from "./_components/pages/articles";
import { serviceList } from "./_components/pages/serviceList";
import { projects } from "./_components/projects/projectsData";
import { SITE_URL } from "./siteInfo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/about", "/founders", "/projects", ...projects.map(({ slug }) => `/projects/${slug}`), "/services", ...serviceList.map(({ slug }) => `/services/${slug}`), ...articles.map(({ slug }) => `/articles/${slug}`)];
  return paths.map((path) => ({ url: SITE_URL + path }));
}
