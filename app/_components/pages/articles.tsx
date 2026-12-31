import Link from "next/link";
import type { ReactNode } from "react";

/** Articles by ONEXA. Add one only when it says something learned from real work. */
export type Article = { slug: string; title: string; heading: string; description: string; published: string; lede: string; body: ReactNode; services: string[]; projects: string[] };

const h2 = "pt-8 text-balance text-[clamp(1.5rem,2.2vw,2.1rem)] font-medium leading-[1.12] tracking-[-.03em] text-[var(--pure-white)] lg:pt-12";
const link = "text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] hover:decoration-[var(--cyan-blue)]";

export const articles: Article[] = [
  {
    slug: "how-to-stop-an-llm-from-guessing",
    title: "How to Stop an LLM From Guessing",
    heading: "How we stop a language model from guessing",
    description: "Five engineering checks ONEXA built into client software so a language model leaves blanks, quotes its evidence and never decides more than it can support.",
    published: "2026-12-31",
    lede: "A language model would rather give a wrong answer than none. These are five checks we built around one in two client projects, and what each of them cannot do.",
    body: <>
      <p>Two of our projects depend on a model reading something messy. <Link href="/projects/momentum-international" className={link}>Momentum International</Link> photographs survey forms filled in by hand, and Google Gemini reads them. <Link href="/projects/cuibex-crm" className={link}>CUIBEX CRM</Link> reads the websites of businesses and judges whether they are worth contacting.</p>
      <p>Both have the same weakness. When the model does not know, its answer looks exactly like the answers it does know. Better instructions help, but they are only requests. So the important rules sit in ordinary code, after the model has answered.</p>

      <h2 className={h2}>1. Make a blank a valid answer</h2>
      <p>If every field has to be filled, a model fills every field. In the survey software, an unreadable answer is supposed to come back empty, and the instructions say so. The model also returns a certainty between 0 and 100 for each value, and one plain sentence for the reviewer when it is unsure.</p>
      <p>Anything below 80 is marked as uncertain. The employee sees where to look first, together with the reason. A certainty that a model reports about itself is not a measurement, though. We use it to sort attention, never to skip the review.</p>

      <h2 className={h2}>2. Name every destination</h2>
      <p>A form has rows, and rows invite a model to answer with a list. Then one skipped line moves every later value into the wrong column, and each of them still looks plausible.</p>
      <p>We give every heading on the form a fixed identifier, and the response has to use those identifiers. Nothing is placed by its position in a list. A response in any other shape is rejected, not interpreted.</p>

      <h2 className={h2}>3. Ask for a quote, then look it up</h2>
      <p>In the CRM, the model has to support its judgment with short quotes from the website. That alone proves little, because a model can invent a quote as easily as an opinion.</p>
      <p>So the code searches for each quote in the text it fetched. Capital letters, quotation marks and spacing are evened out first. The words themselves must match. A quote that is not there is dropped, and so is one of only a word or two. If none survive, the decision changes to “insufficient information”, whatever the model said.</p>

      <h2 className={h2}>4. Keep “no” and “don’t know” apart</h2>
      <p>A website that does not load says nothing about the business behind it. Neither does a page with three words on it. If those reach the model, it may well call the business irrelevant.</p>
      <p>The CRM never sends them. Below a minimum amount of text, code records that there was not enough information, and suggests trying later or adding what the team already knows. Only a site that could be read can be judged.</p>

      <h2 className={h2}>5. Check choices against a real list</h2>
      <p>The model recommends which service might suit a business. It is given the catalogue, but it can still return something that is not in it. The code compares the answer with the list. An unknown service is removed, and a person is asked to choose.</p>
      <p>The same applies to what the business is said to offer: an item that shares no meaningful word with its website is taken out.</p>

      <h2 className={h2}>What this does not solve</h2>
      <p>A real quote can still support a poor conclusion. A digit can be misread with complete confidence. These checks remove what can be proven wrong by comparison, and leave the rest visible. That is why both systems end the same way: a person approves the record, or the email, before it counts.</p>
      <p>If you are adding a model to your own software, start with the fourth check. It needs no model at all, and it removes the mistakes that are hardest to notice later.</p>
    </>,
    services: ["ai-orchestration", "ai-integration"],
    projects: ["momentum-international", "cuibex-crm"],
  },
];
