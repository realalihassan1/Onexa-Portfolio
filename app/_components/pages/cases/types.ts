import type { ReactNode } from "react";

/** One project's page. The frame around it is the same for all; `opening` and `body` are its own. */
export type CaseStudy = {
  /** For search results: under 60 characters with "| ONEXA", and about 150 characters. */
  title: string;
  description: string;
  /** Says what the project is, beneath its name. */
  lede: string;
  /** The picture the page opens with. Beside the title on wide screens, or below it when `below`. */
  opening: ReactNode;
  below?: boolean;
  facts: [string, string][];
  body: ReactNode;
  /** Each with what it does here. Only what the project is known to use. */
  technologies: [string, string][];
  limits: string[];
  /** Slugs of the services it shows, and of projects to read next. */
  services: string[];
  related: string[];
  /** For structured data. Left out where there is no working software to describe. */
  application?: string;
  contact: { name: string; text: string };
};
