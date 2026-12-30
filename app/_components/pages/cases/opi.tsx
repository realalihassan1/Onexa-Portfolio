import { phases, words } from "../../projects/opi/story";
import { grounds } from "../grounds";
import { onGround, Pairs, Points, Prose, Section } from "../parts";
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

export const opi: CaseStudy = {
  title: "OPI: ONEXA Personalized Intelligence",
  description: "ONEXA Personalized Intelligence (OPI) is a design for one knowledge layer: people ask a question and get an answer from their organization’s own documents.",
  lede: "ONEXA Personalized Intelligence. A design for asking questions of everything your organization already knows.",
  opening: <Layer />,
  facts: [["Made by", "ONEXA"], ["Type", "Example project"], ["Status", "Design, shown as a drawing"], ["For", "Organizations with scattered knowledge"]],
  body: <>
    <Section name="The knowledge exists, just not in one place">
      <Prose>
        <p>In most organizations the answer to a question is already written down somewhere: in a document, a record, or an email from last year. Finding it usually means knowing whom to ask.</p>
        <p>A general AI assistant does not solve that. It knows a great deal about the world and nothing about your organization.</p>
      </Prose>
    </Section>

    <section aria-label="The idea" className="-mx-5 grid sm:-mx-8 md:grid-cols-2 lg:-mx-[5vw]">
      <p className="flex min-h-[240px] items-end border-t border-white/12 p-6 text-[clamp(1.7rem,3.2vw,3rem)] font-medium leading-[1.05] tracking-[-.035em] text-[var(--cool-steel)] sm:p-8 lg:min-h-[400px] lg:p-[5vw]"><span className="max-w-[13ch]">{words.contrast[0]}</span></p>
      <p className="flex min-h-[240px] items-end p-6 text-[clamp(1.7rem,3.2vw,3rem)] font-medium leading-[1.05] tracking-[-.035em] sm:p-8 lg:min-h-[400px] lg:p-[5vw]" style={onGround(on)}><span className="max-w-[13ch]">{words.contrast[1]}</span></p>
    </section>

    <Section name="How it is designed to work"><Pairs ordered items={phases.map(({ name, text }) => [name, text] as const)} /></Section>

    <Section name="Why retrieval matters">
      <Prose>
        <p>A language model answers from what it learned in training. Retrieval-Augmented Generation, or RAG, adds a step: before answering, the system looks up the passages that belong to the question and hands them to the model.</p>
        <p>The answer then rests on your documents. When a document changes, the next answer can change with it, and there is no need to train a model again.</p>
      </Prose>
    </Section>

    <Section name="What it is meant for"><Points items={["Asking internal documents a question in everyday language", "Following up without repeating the background", "Bringing scattered knowledge into one place to ask", "Being introduced step by step, one team or source at a time"]} /></Section>
  </>,
  technologies: [["Large language models", "Read the question and write the answer"], ["Retrieval-Augmented Generation", "Finds the passages an answer should rest on"], ["Contextual memory", "Keeps a conversation connected"]],
  limits: ["This page describes a design. It shows a drawing, not screens from a finished application.", "Answers can only be as good and as current as the documents behind them.", "Who may see which document has to be settled before any system like this is introduced."],
  services: ["ai-integration", "business-intelligence"],
  related: ["insight-crm", "onexa-visionary"],
  contact: { name: "Where does your knowledge live?", text: "List the places people look when they need an answer at work. That list decides whether something like OPI makes sense for you." },
};
