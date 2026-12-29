import type { MetadataRoute } from "next";
import { SITE_URL } from "./siteInfo";

/** Every crawler may read the whole site. Search and AI-training crawlers are not told apart here: that is a company decision. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
