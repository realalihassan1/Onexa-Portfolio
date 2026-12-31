import Link from "next/link";
import { phases, words } from "../../projects/opi/story";
import { grounds } from "../grounds";
import { onGround, Pairs, Prose, Section } from "../parts";
import type { CaseStudy } from "./types";

const on = grounds.opi;

/** How OPI is designed to work: separate sources, one layer, one answer. Drawn, because there is no application to show. */
function Layer() {
  const sources = ["Documents", "Records", "Guides", "Notes"];
  return (
    <svg role="img" aria-label="Drawing of the design: documents, records, guides and notes lead into one layer. A question passes through it and comes back as an answer." viewBox="0 0 560 440" className="h-auto w-full" fill="none" stroke="currentColor" strokeWidth="1.2" fontFamily="inherit">
      {sources.map((name, i) => {
        const x = 20 + i * 135;
        return <g key={name}><rect x={x} y="16" width="115" height="76" rx="2" /><path d={`M${x + 14} 36h${60 - (i % 2) * 18}M${x + 14} 48h${78 - i * 8}`} opacity=".45" /><text x={x + 14} y="78" fill="currentColor" stroke="none" fontSize="14">{name}</text><path d={`M${x + 57.5} 92v72`} opacity=".45" /></g>;
      })}
      <rect x="20" y="164" width="520" height="96" rx="2" fill="#14171c" stroke="none" />
      <text x="44" y="219" fill="#f8faff" stroke="none" fontSize="22" fontWeight="500">One intelligence layer</text>
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${330 + i * 32} 196v32`} stroke="#6aa5ff" opacity={0.35 + i * 0.12} strokeWidth="2" />)}
      <path d="M150 352v-92M410 260v92" /><path d="m144 270 6-10 6 10M404 342l6 10 6-10" />
      <rect x="20" y="352" width="260" height="72" rx="2" /><rect x="300" y="352" width="240" height="72" rx="2" />
      <text x="44" y="394" fill="currentColor" stroke="none" fontSize="16">A question</text><text x="324" y="394" fill="currentColor" stroke="none" fontSize="16">An answer in plain words</text>
    </svg>
  );
}

const link = "text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]";

export const opi: CaseStudy = {
  title: "OPI: ONEXA Personalized Intelligence",
  description: "ONEXA Personalized Intelligence (OPI) is the reasoning framework behind ONEXA solutions, and a capability integrated into a client’s own business workflows.",
  lede: "ONEXA Personalized Intelligence. The reasoning behind our solutions, and a capability we integrate into a client’s own workflow.",
  opening: <Layer />,
  facts: [["Made by", "ONEXA"], ["Type", "Framework and capability"], ["Supports", "Business logic and decisions"], ["Delivered as", "Part of a client’s system"]],
  body: <>
    <Section name="What OPI is">
      <Prose>
        <p>OPI stands for ONEXA Personalized Intelligence. It is the intelligence and reasoning capability behind ONEXA solutions: a framework for combining what a business knows, the rules it works by, and the judgment of a language model.</p>
        <p>It has two sides. We use it as the foundation when we design a system. It can also be deployed inside a client’s business, where it supports decisions within an existing workflow. It is not a separate product to subscribe to.</p>
      </Prose>
    </Section>

    <Section name="Why a model alone is not enough">
      <Prose>
        <p>A general assistant knows a great deal about the world and nothing about your organization. It has not read your documents, does not know your criteria, and cannot tell which of its answers you may act on.</p>
        <p>Personalized means the opposite order. Your knowledge and your rules come first, and the model reasons inside them.</p>
      </Prose>
    </Section>

    <section aria-label="The idea" className="-mx-5 grid sm:-mx-8 md:grid-cols-2 lg:-mx-[5vw]">
      <p className="flex min-h-[240px] items-end border-t border-white/12 p-6 text-[clamp(1.7rem,3.2vw,3rem)] font-medium leading-[1.05] tracking-[-.035em] text-[var(--cool-steel)] sm:p-8 lg:min-h-[400px] lg:p-[5vw]"><span className="max-w-[13ch]">{words.contrast[0]}</span></p>
      <p className="flex min-h-[240px] items-end p-6 text-[clamp(1.7rem,3.2vw,3rem)] font-medium leading-[1.05] tracking-[-.035em] sm:p-8 lg:min-h-[400px] lg:p-[5vw]" style={onGround(on)}><span className="max-w-[13ch]">{words.contrast[1]}</span></p>
    </section>

    <Section name="What it can do for a business">
      <Pairs items={[
        ["Support a decision", "Your rules and the relevant facts are brought together, with the reason beside the suggestion."],
        ["Identify opportunities", "Information about a business is read for needs it states, and for needs it only suggests."],
        ["Generate leads", "Businesses are found, researched and compared with your criteria."],
        ["Suggest the right solution", "A need is matched with a service that really exists in your catalogue."],
        ["Answer from your knowledge", "Questions are answered from an organization’s own documents."],
      ]} />
    </Section>

    <Section name="Where you can see the reasoning">
      <Prose>
        <p>The same way of reasoning shows in two systems that already run. <Link href="/projects/insight-crm" className={link}>Insight</Link>, our own CRM, marks every finding as stated, possible or unknown before it proposes an opportunity.</p>
        <p><Link href="/projects/cuibex-crm" className={link}>CUIBEX CRM</Link> lets a model suggest which service fits a business. Code then checks the quotes and the catalogue, and a person decides.</p>
      </Prose>
    </Section>

    <Section name="From knowledge to an answer">
      <p className="mb-8 max-w-[60ch] text-pretty leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8">This is how OPI is designed to work when the source is an organization’s own knowledge.</p>
      <Pairs ordered items={phases.map(({ name, text }) => [name, text] as const)} />
    </Section>
  </>,
  technologies: [["Large language models", "Read the question or the record, and reason about it"], ["Business rules in code", "Set what counts as a match, and what may never happen"], ["Retrieval-Augmented Generation", "Finds the passages an answer should rest on"], ["Contextual memory", "Keeps a conversation connected"]],
  limits: ["OPI is integrated into a client’s system. There is no separate application to sign up for.", "What it covers depends on each integration: which sources are connected, and which rules are set.", "The picture on this page is a drawing of the design, not a screen.", "Its suggestions support a decision. A person still makes it.", "Who may see which document has to be settled before an organization’s knowledge is connected."],
  services: ["ai-orchestration", "ai-agents", "ai-integration"],
  related: ["insight-crm", "cuibex-crm"],
  contact: { name: "Which decision should be easier?", text: "Tell us about a decision your team makes again and again, and what they look at before making it. That is where OPI would begin." },
};
