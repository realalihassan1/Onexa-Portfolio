import { clamp } from "../shapes";

/** Steps: 0 the project, 1 the search, 2 a website, 3 the research, 4 the decision, 5 the emails, 6 by hand, 7 as one campaign, 8 the queue, 9 the whole workflow, 10 the software, 11 the conclusion. */
export const LAST = 11;
/** Where each step rests, in screens scrolled since the project began. */
export const steps = [0, 0.9, 1.8, 2.65, 3.5, 4.4, 5.25, 6, 6.95, 7.85, 8.7, 9.5];

/** The step on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  let k = 0;
  while (k < LAST - 1 && screensIn >= steps[k + 1]) k++;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.18) / 0.64);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

/** The three acts and the software, each reached directly. */
export const acts = [{ name: "Intelligence", at: 1, to: 3 }, { name: "Organisation", at: 4, to: 4 }, { name: "Automation", at: 5, to: 9 }, { name: "The software", at: 10, to: 11 }];

const folder = "/projects/insight";
export type Screen = { wide: string; narrow: string; alt: string };
const screen = (name: string, alt: string): Screen => ({ wide: `${folder}/${name}.webp`, narrow: `${folder}/${name}-narrow.webp`, alt });
export const WIDE = [1600, 1000] as const, NARROW = [840, 1050] as const;

export type Box = [x: number, y: number, width: number, height: number];
/** The research screen as captured, in its own units, and where its three kinds of information lie. */
export const findings = screen("findings", "Insight’s research on a sample dental clinic: a description, services, the evidence found on its website, a possible opportunity and what is unknown");
export const FINDINGS = { wide: [964, 661.5], narrow: [454, 1003.5] } as const;
export const kinds: { name: string; text: string; wide: Box; narrow: Box }[] = [
  { name: "Stated", text: "Written on the website, with the page it came from.", wide: [10, 418, 944, 86], narrow: [6, 618, 442, 126] },
  { name: "Possible", text: "Suggested by a stated fact. Still to be confirmed.", wide: [480, 506, 472, 153], narrow: [6, 848, 442, 152] },
  { name: "Unknown", text: "Not on the website, and recorded as unknown.", wide: [632, 341, 320, 76], narrow: [6, 562, 442, 54] },
];

/** The eight invented businesses. The first five are contacted; the others stop where their records stop. */
export type Business = {
  name: string; short: string; site: string;
  /** What each part of the search adds. */
  known: [string, string, string];
  /** The reason for the decision, in full and in short. */
  reason: string; brief: string;
  /** Place on the search area. */
  on: [number, number];
  /** Where its line ends in the complete workflow, in stages. */
  until: number;
  /** For the email. */
  says?: string; about?: string; service?: string; subject?: string;
};
const phone = (i: number) => `(912) 555-01${String(i - 1).padStart(2, "0")}, ${i} Sample Street`;
const site = "Has a website to read", none = "No website listed";
export const businesses: Business[] = [
  { name: "Sample Dental Studio", short: "Dental", site: "sample-dental.example", known: ["Dental clinic", phone(1), site], on: [0.56, 0], until: 7, reason: "Appointments are requested by phone or email", brief: "Relevant",
    says: "Patients request an appointment by phone or by email, and our front desk confirms every request.", about: "appointment requests", service: "Business Process Automation", subject: "Appointment requests at Sample Dental Studio" },
  { name: "Sample Moving Company", short: "Moving", site: "sample-movers.example", known: ["Moving service", phone(2), site], on: [0.43, 0.33], until: 7, reason: "Quotes are prepared by email", brief: "Relevant",
    says: "Send us a list of your items and we will prepare a quote for your move by email.", about: "quote preparation", service: "Business Process Automation", subject: "Quote preparation at Sample Moving Company" },
  { name: "Sample Language School", short: "School", site: "sample-language.example", known: ["Language school", phone(3), site], on: [0.93, 0.17], until: 7, reason: "New students write in with questions", brief: "Relevant",
    says: "New students write to us with questions about levels, dates and course materials.", about: "answering student questions", service: "AI Agents & Intelligent Automation", subject: "Student questions at Sample Language School" },
  { name: "Sample Print Shop", short: "Print", site: "sample-print.example", known: ["Print shop", phone(4), site], on: [0.1, 0.8], until: 7, reason: "Orders are taken on paper forms", brief: "Relevant",
    says: "Orders are collected on a paper form at the counter and scheduled the same day.", about: "order intake", service: "Custom Software Development", subject: "Order intake at Sample Print Shop" },
  { name: "Sample Property Office", short: "Property", site: "sample-property.example", known: ["Property management", phone(5), site], on: [0.55, 0.95], until: 7, reason: "Repair requests arrive by email", brief: "Relevant",
    says: "Tenants report repairs by email and our office passes each request to a contractor.", about: "passing on repair requests", service: "Business Process Automation", subject: "Repair requests at Sample Property Office" },
  { name: "Sample Bakery", short: "Bakery", site: "sample-bakery.example", known: ["Bakery", phone(6), site], on: [0, 0.05], until: 5, reason: "Nothing here that ONEXA’s services could support", brief: "Not relevant" },
  { name: "Sample Garden Centre", short: "Garden", site: "sample-garden.example", known: ["Garden centre", phone(7), site], on: [0.88, 0.58], until: 6, reason: "Suitable, but its website lists no email", brief: "No email found" },
  { name: "Sample Repair Garage", short: "Garage", site: "", known: ["Garage", phone(9), none], on: [0.02, 0.5], until: 1, reason: "No website and no email address", brief: "No website" },
];
export const CHOSEN = 5;

/** What the search adds to each record. */
export const adds = [{ name: "Discover", text: "Who is there" }, { name: "Collect", text: "How to reach them" }, { name: "Understand", text: "What can be read next" }];

/** The sample clinic's website, as it was written for the demonstration. */
export const pages = [
  { name: "Home", heading: "Sample Dental Studio", lines: ["A sample dental clinic with two treatment rooms."], mark: "Patients request an appointment by phone or by email, and our front desk confirms every request.", kept: "How appointments are requested" },
  { name: "About", heading: "About us", lines: ["A sample dental clinic with two treatment rooms."], mark: "We work with families and local residents.", kept: "Who its customers are" },
  { name: "Services", heading: "Services", lines: [], mark: "Check-ups. Hygiene visits. Orthodontics.", kept: "What it offers" },
  { name: "Contact", heading: "Contact", lines: ["Write to"], mark: "hello@sample-dental.example", kept: "A public email address" },
];

/** What is repeated for every prospect by hand, and what the campaign does instead. */
export const chores = [
  { task: "Check the address", short: "Check", stage: "Addresses are checked", detail: "Invalid, blocked or already contacted addresses are held back." },
  { task: "Write the email", short: "Write", stage: "Emails are written", detail: "One draft per prospect, from its own record." },
  { task: "Read it through", short: "Read", stage: "A person approves", detail: "Edit, rewrite or discard any draft first." },
  { task: "Send it", short: "Send", stage: "The queue sends", detail: "One after another, within the account’s limits." },
];

/** The complete workflow, and the step that tells more about each stage. */
export const workflow = [
  { name: "Business discovery", at: 1 }, { name: "Website analysis", at: 2 }, { name: "AI-assisted research", at: 3 }, { name: "Data enrichment", at: 3 },
  { name: "Prospect qualification", at: 4 }, { name: "CRM organisation", at: 4 }, { name: "Automated email outreach", at: 5 },
];

export const screens: { name: string; screen: Screen }[] = [
  { name: "Overview", screen: screen("overview", "Pipeline overview with sample records: totals for businesses, emails and sends, and the qualified leads") },
  { name: "Businesses", screen: screen("businesses", "The businesses found by a search: eight sample records with address, phone, website and source") },
  { name: "Research", screen: screen("research", "Business research on a sample dental clinic, with services, evidence and a possible opportunity") },
  { name: "Email review", screen: screen("email", "The email editor with a draft to a sample business, ready to be edited, rewritten, approved or discarded") },
  { name: "Campaign queue", screen: screen("queue", "The campaign queue while a sample campaign is running: two of five emails accepted, with pause and cancel buttons") },
];

export const words = {
  line: "Business intelligence that moves opportunity forward.",
  idea: "Discover businesses. Understand opportunities. Automate the connection.",
  search: { title: "It begins with a search.", text: "A type of business and a place. Insight searches several business directories together, merges duplicates and keeps every match.", note: "Local services in Chatham County, Georgia. All eight businesses are invented samples." },
  site: { title: "Then it reads their websites.", text: "Insight opens up to six public pages of each website and keeps the text and contact details it finds there.", kept: "Kept from this page", rest: "Six more websites to read" },
  research: { title: "What is known stays apart from what is only possible.", text: "A language model researches the pages and enriches the record. Each finding is marked as one of three kinds." },
  decide: { title: "Eight found. Five worth an email.", text: "Every record is kept and sorted by what the research supports. A person can overrule a decision, with a reason.", yes: "To contact", no: "Kept, not contacted" },
  write: { title: "Each email starts from its own record.", text: "Choose a prospect. The draft uses what its website says, and names one service that may fit.", says: "From its website", fits: "A possible fit" },
  hand: { title: "By hand, that is twenty small jobs.", text: "Four for each prospect, repeated from the top every time.", go: "Make it one campaign" },
  one: { title: "In Insight, it is one campaign.", text: "The repeated work runs as a single workflow. A person steps in to approve.", go: "Back to doing it by hand" },
  queue: { title: "Emails leave one at a time.", text: "The queue leaves a pause between emails and respects each account’s daily limit.", note: "Shown on this page only: nothing is sent. Accepted means the mail server took the email, not that it was delivered." },
  whole: { title: "One workflow, from first search to last email.", text: "Each line is one business. Choose a stage to go back to it." },
  product: { title: "From business discovery to intelligent, automated outreach.", note: "The software itself, running with invented sample records." },
  end: ["Understand the opportunity.", "Automate the process.", "Move business forward."],
};
