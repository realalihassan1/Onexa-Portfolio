import { findings, kinds, workflow } from "../../projects/insight/story";
import { grounds } from "../grounds";
import { Pairs, Picture, Plate, Points, Prose, Section, type Shot } from "../parts";
import type { CaseStudy } from "./types";

const folder = "/projects/insight";
const on = grounds.insight;
const screen = (name: string, alt: string): Shot => ({ src: `${folder}/${name}.webp`, size: [1600, 1000], alt, narrow: { src: `${folder}/${name}-narrow.webp`, size: [840, 1050] } });

export const insight: CaseStudy = {
  title: "Insight: A CRM That Researches Businesses",
  description: "Insight is ONEXA’s own CRM. It finds local businesses, reads their websites, separates facts from guesses, and sends approved emails through a paced queue.",
  lede: "Our own CRM. It finds businesses, researches them, and keeps facts apart from guesses.",
  opening: <Picture first shot={screen("overview", "Insight’s pipeline overview with sample records: totals for businesses, emails and qualified leads")} className="rounded-t-[3px]" />,
  below: true,
  facts: [["Made by", "ONEXA, for our own field"], ["Type", "Example project"], ["Used for", "Research and outreach"], ["Shown with", "Invented sample records"]],
  flow: { name: "From one search to a paced campaign", steps: [
    ["person", "A search is started", "A type of business and a place."],
    ["code", "Directories are merged", "And duplicates removed."],
    ["ai", "Websites are researched", "Facts, possibilities and unknowns are labelled."],
    ["ai", "An email is drafted", "From what the business says about itself."],
    ["person", "Someone approves it", "Or edits it, or discards it."],
    ["code", "The queue sends it", "With pauses, up to a daily limit."],
  ] },
  body: <>
    <Section name="Guesses look just like facts">
      <Prose>
        <p>Research on a new business mixes three things: what its website says, what that might mean, and what nobody knows. Once they are typed into the same notes field, they look equally true. The first email then opens with an assumption.</p>
        <p>Insight was built to stop that at the source. Every finding is stored with a label that says which of the three it is.</p>
      </Prose>
    </Section>

    <Section name="Stated, possible, unknown" wide>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
        <Plate on={on} shot={{ src: findings.wide, size: [1640, 1125], alt: findings.alt, narrow: { src: findings.narrow, size: [820, 1812] } }} caption="Research on an invented dental clinic, as the software shows it." />
        <dl>
          {kinds.map(({ name, text }) => <div key={name} className="border-t border-white/12 py-6 first:border-t-0 first:pt-0"><dt className="text-2xl font-medium tracking-[-.025em] text-[var(--pure-white)]">{name}</dt><dd className="mt-2 max-w-[36ch] text-pretty leading-7 text-[#b7c1d2]">{text}</dd></div>)}
        </dl>
      </div>
    </Section>

    <Section name="From a search to a sent email" wide>
      <ol className="grid gap-x-10 border-t border-white/12 sm:grid-cols-2 lg:grid-cols-4">
        {workflow.map(({ name }, i) => <li key={name} className="flex gap-4 border-b border-white/12 py-5 text-lg font-medium leading-6 tracking-[-.015em] text-[var(--pure-white)]"><span aria-hidden="true" className="tabular-nums text-[var(--cool-steel)]">{i + 1}</span>{name}</li>)}
      </ol>
      <div className="mt-12 grid gap-10 lg:mt-20 lg:grid-cols-2 lg:gap-14">
        <figure>
          <Plate on={on} shot={screen("businesses", "Eight sample businesses found by a search, with address, phone, website and source")} />
          <figcaption className="mt-5 max-w-[52ch] text-pretty leading-7 text-[#b7c1d2]"><strong className="block font-medium text-[var(--pure-white)]">One search, several directories</strong>A type of business and a place are enough to start. Results from several directories are merged and duplicates removed. Up to six public pages of each website are then read.</figcaption>
        </figure>
        <figure className="lg:mt-24">
          <Plate on={on} shot={screen("email", "The email editor with a draft to a sample business and buttons to edit, rewrite, approve or discard it")} />
          <figcaption className="mt-5 max-w-[52ch] text-pretty leading-7 text-[#b7c1d2]"><strong className="block font-medium text-[var(--pure-white)]">A draft that starts from the record</strong>Each email uses what the business says about itself and names one service that may fit. A person edits, approves or discards it.</figcaption>
        </figure>
      </div>
    </Section>

    <Section name="A queue instead of a send button">
      <Prose>
        <p>Approved emails do not leave all at once. The queue sends them one after another, leaves a pause between them, and stops at each account’s daily limit. A campaign can be paused or cancelled while it runs.</p>
      </Prose>
      <Plate on={on} className="mt-8" shot={screen("queue", "The campaign queue while a sample campaign is running: two of five emails accepted, with pause and cancel buttons")} />
    </Section>

    <Section name="What people control">
      <Points items={["Overrule any decision about a business, and record the reason", "Edit, rewrite, approve or discard every draft", "Pause or cancel a running campaign", "Export the businesses found to Excel"]} />
    </Section>
  </>,
  technologies: [["Python and FastAPI", "Run discovery, research and the sending queue"], ["Next.js", "The workspace in the browser"], ["MongoDB", "Holds businesses, findings and campaigns"], ["Language model", "Researches pages and drafts emails"], ["Business data extraction", "Combines directories and public web pages"]],
  limits: ["“Accepted” means a mail server took the email. It does not confirm delivery.", "A possible opportunity is a suggestion. Only the business itself can confirm it.", "Businesses without a website are listed but cannot be researched.", "All businesses in these screens are invented."],
  services: ["crm-development", "business-intelligence", "workflow-automation"],
  related: ["cuibex-crm", "opi"],
  application: "BusinessApplication",
  contact: { name: "Want research you can rely on?", text: "Tell us what you look up about a new customer before you write to them, and where you look. That list is the first draft of your system." },
};
