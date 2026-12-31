import { projects } from "../projects/projectsData";
import { grounds } from "./grounds";

/** Small copies of each project's main screen, in public/projects/wall. OPI is a framework, so it has no screen. */
const order = ["finwise-ai", "insight-crm", "alaya-eye-care", "cuibex-crm", "momentum-international", "onexa-visionary", "opi", "mediguide-ai", "face-recognition"];

export const thumbnail = (slug: string) => slug === "opi" ? undefined : `/projects/wall/${slug}.webp`;

/** From left to right, with client work in the middle. */
export const wall = order.map((slug) => {
  const { id, name } = projects.find((project) => project.slug === slug)!;
  return { slug, name, src: thumbnail(slug), ground: grounds[id].ground, ink: grounds[id].ink };
});
