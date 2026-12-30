import { outcomes, screens } from "../../projects/cuibex/story";
import { grounds } from "../grounds";
import { Pairs, Picture, Plate, Prose, Section, type Shot } from "../parts";
import type { CaseStudy } from "./types";

const on = grounds["cuibex-crm"];
const shot = (name: keyof typeof screens): Shot => {
  const screen: { src: string; size: [number, number]; alt: string; phone?: { src: string; size: [number, number] } } = screens[name];
  return { src: screen.src, size: screen.size, alt: screen.alt, narrow: screen.phone };
};

export const cuibex: CaseStudy = {
  title: "CUIBEX CRM: Lead Discovery and Outreach",
  description: "A custom CRM built for CUIBEX. It finds businesses by trade and place, reads their websites, qualifies them with quoted evidence and prepares outreach emails.",
  lede: "A CRM that finds businesses, reads their websites, and prepares outreach that a person approves.",
  opening: <Picture first shot={{ src: "/projects/cuibex/interface.webp", size: [1600, 1000], alt: "CUIBEX CRM with invented companies: the lead search, result counts and a map of the businesses found" }} className="rounded-t-[3px]" />,
  below: true,
  facts: [["Client", "CUIBEX"], ["Type", "Client project"], ["Used for", "Business development"], ["Covers", "Search, research, qualification, email"]],
  body: <>
    <Section name="Prospecting is many jobs at once">
      <Prose>
        <p>Before anyone can write a useful first email, someone has to find the business, check its website, look for a contact address, decide whether it is a match, and keep a note of all that. When each step lives in a different tool, most of the day goes into moving between them.</p>
        <p>CUIBEX needed those steps in one system, without handing the judgment over to a machine.</p>
      </Prose>
    </Section>

    <Section name="Start with a trade and a place" wide>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
        <Plate shot={shot("map")} on={on} />
        <div className="space-y-5 text-pretty leading-7 text-[#b7c1d2] lg:self-end">
          <p>A search takes a business type with a state, county, city or ZIP code. The businesses found appear on a map and in a list. Repeats are removed by website, email, phone number and name.</p>
          <p>A browser extension adds a second way in. On an open directory page it collects the business websites it can see, and leaves out social profiles, directory pages and duplicates.</p>
        </div>
      </div>
      <Plate shot={shot("directory")} on={on} className="mt-8 lg:mt-14 lg:ml-auto lg:w-[72%]" caption="Websites collected from a directory page, waiting for a person to keep or remove them." />
    </Section>

    <Section name="Every claim needs a quote" wide>
      <div className="max-w-[68ch]">
        <Prose>
          <p>The system reads up to six pages of each website. A language model then says whether the business is relevant and which service fits it, and must quote the website to support that.</p>
          <p>Each quote is then checked, word for word, against the text of the site. <strong className="font-medium text-[var(--pure-white)]">A quote that is not there is dropped.</strong> That keeps invented reasons out of the record.</p>
        </Prose>
      </div>
      <Plate shot={shot("evidence")} on={on} className="mt-10" />
    </Section>

    <Section name="Two questions sort every business" wide>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-14">
        <div>
          <p className="max-w-[44ch] text-pretty leading-7 text-[#b7c1d2]">Does it match the search? Is there a suitable email address? Addresses are marked valid, invalid or unknown, and a missing one stays visibly missing.</p>
          <dl className="mt-8">
            {outcomes.map(({ name, text, colour }) => (
              <div key={name} className="flex items-baseline gap-4 border-t border-white/12 py-4">
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} />
                <dt className="w-32 font-medium text-[var(--pure-white)]">{name}</dt><dd className="text-[#b7c1d2]">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Plate shot={shot("results")} on={on} />
      </div>
    </Section>

    <Section name="A person sends, never the software alone" wide>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Plate shot={shot("email")} on={on} className="lg:row-span-2" />
        <Pairs items={[["Written for one business", "Each draft uses the business, the service that fits it and the type of recipient."], ["Open to changes", "People can edit it, ask for a rewrite in another tone, or preview the final email."], ["Confirmed by hand", "Live sending needs a person’s confirmation. A dry run goes through the campaign without sending."], ["Kept within limits", "Daily limits apply, and anyone on the do-not-email list is skipped."]]} />
      </div>
    </Section>
  </>,
  technologies: [["Python and FastAPI", "Run the search, research and campaigns"], ["Next.js", "The interface people work in"], ["Language model", "Judges relevance, quotes evidence and drafts emails"], ["Web data extraction", "Reads public website and directory pages"], ["Browser extension", "Collects websites from directory pages"], ["JWT authentication", "Keeps the CRM behind sign-in"]],
  limits: ["The language model suggests. People decide which businesses to contact and what to send.", "It reads what a website says publicly. A business with little online stays in review.", "An email that was accepted for sending has not necessarily been read, or even delivered.", "The companies in these screens are invented. We do not publish client data or sales results."],
  services: ["crm-development", "workflow-automation", "ai-integration", "business-intelligence"],
  related: ["insight-crm", "momentum-international"],
  application: "BusinessApplication",
  contact: { name: "Need a CRM that fits how you sell?", text: "Tell us how you find customers today, step by step, including the parts done by hand. We will tell you which of them software can take over." },
};
