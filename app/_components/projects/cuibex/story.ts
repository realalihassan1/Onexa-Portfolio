import { clamp } from "../shapes";

/**
 * Words, media and camera for CUIBEX CRM.
 * Its steps are 0 the city of businesses, 1 discovery, 2 directories, 3 websites, 4 extraction, 5 validation and enrichment,
 * 6 qualification, 7 one email, 8 the outreach network, 9 the whole platform.
 * Screens were captured from the real CRM running on invented companies, so they hold no client or prospect data.
 */

const folder = "/projects/cuibex";

/** The seven stages, and the step at which each one is told. */
export const stages = [
  { name: "Discover", step: 1 }, { name: "Research", step: 2 }, { name: "Extract", step: 4 }, { name: "Validate", step: 5 },
  { name: "Enrich", step: 5 }, { name: "Qualify", step: 6 }, { name: "Outreach", step: 7 },
];

export const words = {
  title: ["CUIBEX", "CRM"],
  problem: "Finding qualified prospects, collecting reliable business information, researching websites and directories, validating collected data and performing repetitive outreach activities can be time-consuming and difficult to organise.",
  solution: "An intelligent business automation platform that streamlines discovery, website intelligence, directory research, data extraction, validation, enrichment, prospect qualification and outreach workflows.",
  sample: "Real interface, invented companies",
  discover: { title: "Start with a trade and a place.", text: "A search by business type, state, county, city or ZIP finds the businesses there and puts them on a map. Repeats are removed by website, email, phone and name." },
  directory: { title: "Directories give up a list.", text: "A browser extension collects the business websites visible on an open directory page. Social profiles, directory pages and duplicates are left out." },
  website: { title: "Websites explain the business.", text: "Up to six pages are read. The language model says why a business is relevant and quotes the site. A quote that isn’t there word for word is dropped." },
  extract: { title: "Scattered details become one record.", text: "Each business is taken apart into the same few facts." },
  validate: { title: "Validate", text: "Every email address is marked valid, invalid or unknown. A missing one leaves a visible gap." },
  enrich: { title: "Enrich", text: "Its website adds the business type, services, customers and kinds of project." },
  qualify: { title: "Two questions sort every business.", text: "Does it match the search? Is there a suitable email address?" },
  email: { title: "One email, written for one business.", text: "Each draft draws on the business, the service that fits it and the type of recipient. People can edit it, ask for a rewrite or preview it before anything is sent." },
  network: { title: "Four ways in. One careful way out.", text: "Live sending needs a person’s confirmation, keeps to daily limits and skips anyone on the do-not-email list." },
};

export const facts = ["Business name", "Website", "Email", "Phone", "Address"];

export const outcomes = [
  { name: "Qualified", text: "Yes to both", colour: "#4caf5f" },
  { name: "Needs review", text: "Something is missing", colour: "#f6c51b" },
  { name: "Unqualified", text: "Not a match", colour: "#e5434f" },
];

/** Where outreach begins. Choosing one lights its route on the map. */
export const channels = ["Map search", "Directory leads", "Website outreach", "Manual email"];

export type Screen = { src: string; size: [number, number]; phone?: { src: string; size: [number, number] }; alt: string };
export const screens = {
  map: { src: `${folder}/map.webp`, size: [1500, 1173], phone: { src: `${folder}/map-phone.webp`, size: [800, 1023] }, alt: "CUIBEX business discovery: a map of Savannah with a marker for each business found, and a list of the businesses beside it" },
  directory: { src: `${folder}/directory.webp`, size: [1500, 713], phone: { src: `${folder}/directory-phone.webp`, size: [800, 1154] }, alt: "CUIBEX directory review: four website addresses extracted, two selected and one rejected" },
  evidence: { src: `${folder}/evidence.webp`, size: [1500, 815], phone: { src: `${folder}/evidence-phone.webp`, size: [800, 1306] }, alt: "CUIBEX website analysis: a relevant prospect, the best-fitting service and two quotes checked against the website" },
  results: { src: `${folder}/results.webp`, size: [1500, 908], alt: "CUIBEX results table: thirteen businesses, each marked qualified, needs review or unqualified" },
  email: { src: `${folder}/email.webp`, size: [1500, 1445], phone: { src: `${folder}/email-phone.webp`, size: [800, 1037] }, alt: "CUIBEX email editor: subject, email body, and buttons that ask the AI to rewrite the email" },
  campaign: { src: `${folder}/campaign.webp`, size: [1500, 364], alt: "CUIBEX campaign queue: a sample campaign that finished a dry run of ten emails" },
} satisfies Record<string, Screen>;

/** Screens of scrolling at which each step begins. */
export const steps = [0, 0.9, 1.65, 2.4, 3.15, 3.8, 4.5, 5.25, 6.05, 6.95];
export const LAST = steps.length - 1;

/** Screens scrolled within the project, as a step. Rests at each whole step. */
export function toStep(screensIn: number) {
  let k = 0;
  while (k < LAST - 1 && screensIn >= steps[k + 1]) k++;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.2) / 0.62);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

/** Districts of the city, on the ground: across to the lower right, and to the lower left. */
export const places = {
  discover: [-5, -3], directory: [0.4, -6.4], website: [5.6, -3.4], extract: [6, 2.6], qualify: [1, 6], outreach: [-4.6, 4.2],
} satisfies Record<string, [number, number]>;

/** The view: the point looked at, its place on the screen (-1 to 1), size, compass turn and height of the camera in degrees. */
export type Shot = { on: [number, number, number]; at: [number, number]; size: number; turn: number; tilt: number };
const on = ([x, z]: number[], y = 0): [number, number, number] => [x, y, z];
const shot = (target: [number, number, number], at: [number, number], size: number, turn = -45, tilt = 35): Shot => ({ on: target, at, size, turn, tilt });

export const above = { desktop: shot([0, 0, 0], [0.2, 0], 0.2, -8, 86), stacked: shot([0, 0, 0], [0, 0.3], 0.13, -8, 86) };

export const shots: Record<"desktop" | "stacked" | "sideways", Shot[]> = {
  desktop: [
    shot(on(places.discover), [0.4, -0.06], 0.5, -38, 34),
    shot(on(places.discover, 0.5), [-0.46, -0.42], 0.5, -48, 40),
    shot(on(places.directory, 1.2), [-0.46, -0.02], 0.78, -28, 24),
    shot(on(places.website, 0.3), [0.48, -0.02], 0.6, -45, 44),
    shot(on(places.extract, 0.8), [0.02, 0.12], 0.72, -45, 28),
    shot(on(places.extract, 0.8), [0.02, 0.14], 0.8, -62, 30),
    shot(on(places.qualify, 0.6), [-0.44, 0.02], 0.68, -40, 32),
    shot(on(places.outreach, 1), [-0.46, -0.32], 0.7, -52, 24),
    shot([-1, 0.6, 0.6], [0.3, 0.02], 0.33, -45, 35.26),
    shot([0, -11, 0], [0.47, 0.0], 0.13, -45, 35.26),
  ],
  stacked: [
    shot(on(places.discover), [0.12, 0.5], 0.38, -38, 36),
    shot(on(places.discover, 0.5), [-0.3, -0.2], 0.36, -48, 40),
    shot(on(places.directory, 1.2), [-0.3, -0.16], 0.42, -28, 24),
    shot(on(places.website, 0.3), [0.1, -0.16], 0.36, -45, 44),
    shot(on(places.extract, 0.8), [0, 0.3], 0.44, -45, 28),
    shot(on(places.extract, 0.8), [0, 0.3], 0.46, -62, 30),
    shot(on(places.qualify, 0.6), [0, 0.32], 0.42, -40, 32),
    shot(on(places.outreach, 1), [-0.2, -0.16], 0.42, -52, 24),
    shot([-1, 0.6, 0.6], [0, 0.32], 0.19, -45, 35.26),
    shot([0, -11, 0], [0, 0.37], 0.072, -45, 35.26),
  ],
  sideways: [
    shot(on(places.discover), [0.45, 0], 0.55, -38, 34),
    shot(on(places.discover, 0.5), [0.3, -0.2], 0.5, -48, 40),
    shot(on(places.directory, 1.2), [0.1, 0], 0.7, -28, 24),
    shot(on(places.website, 0.3), [0.1, 0], 0.6, -45, 44),
    shot(on(places.extract, 0.8), [0.45, 0.05], 0.66, -45, 28),
    shot(on(places.extract, 0.8), [0.45, 0.05], 0.7, -62, 30),
    shot(on(places.qualify, 0.6), [0.45, 0.05], 0.62, -40, 32),
    shot(on(places.outreach, 1), [0.1, 0], 0.6, -52, 24),
    shot([-1, 0.6, 0.6], [0.45, 0], 0.32, -45, 35.26),
    shot([0, -11, 0], [0.5, -0.06], 0.074, -45, 35.26),
  ],
};
