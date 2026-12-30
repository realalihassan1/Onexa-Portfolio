import type { MetadataRoute } from "next";
import { serviceList } from "./_components/pages/serviceList";
import { projects } from "./_components/projects/projectsData";
import { SITE_URL } from "./siteInfo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/about", "/projects", ...projects.map(({ slug }) => `/projects/${slug}`), "/services", ...serviceList.map(({ slug }) => `/services/${slug}`)];
  return paths.map((path) => ({ url: SITE_URL + path }));
}
