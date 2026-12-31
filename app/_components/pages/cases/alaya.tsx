import { forms, parts, reports } from "../../projects/alaya/story";
import { grounds } from "../grounds";
import { onGround, Picture, Prose, Section } from "../parts";
import type { CaseStudy } from "./types";

const on = grounds["alaya-eye-care"];
const examinations = ["Vision", "MG", "EOM", "Ortho", "Tension", "Ant segment", "Disc", "Macula", "Periphery"];

export const alaya: CaseStudy = {
  title: "Alaya Eye Care: Clinical Report Software",
  description: "Software ONEXA built for Alaya Eye Care in Multan. One structured eye examination form produces an editable Word report and a print-ready A4 page.",
  lede: "One examination form for an eye clinic, which writes the patient report by itself.",
  opening: <Picture first shot={{ src: "/projects/alaya/interface.webp", size: [1920, 1200], alt: "The empty examination report form with patient information and the eye examination table" }} className="rounded-[3px] shadow-[0_18px_44px_-18px_rgb(20_38_58/.35)]" />,
  facts: [["Client", "Alaya Eye Care, Multan"], ["Type", "Client project"], ["Used for", "Eye examination reports"], ["Output", "Word document and A4 print"]],
  flow: { name: "From an examination to a printed report", steps: [
    ["person", "The clinician examines", "Nothing about that changes."],
    ["person", "One form is filled in", "In the order of the visit."],
    ["code", "The report is written", "Headings, table and layout are taken care of."],
    ["result", "Word and A4", "An editable document and a print-ready page."],
  ] },
  body: <>
    <Section name="The same document, rebuilt for every patient">
      <Prose>
        <p>After each examination the clinic prepared a report by hand: patient details, a table with findings for both eyes, notes, and medication. The findings were different every time. The document around them was not, yet it had to be laid out again.</p>
      </Prose>
    </Section>

    <Section name="Fill in the form, and the report exists">
      <Prose>
        <p>We turned the report into a form that follows the order of an examination. The clinician records what they find. Headings, table and layout are taken care of, so every report has the same structure.</p>
      </Prose>
    </Section>

    <Section name="Four parts, in the order of the visit" wide>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <ol className="lg:sticky lg:top-28 lg:self-start">
          {parts.map(({ title, text }, i) => (
            <li key={title} className="border-t border-white/12 py-6 lg:py-7">
              <h3 className="flex gap-4 text-xl font-medium tracking-[-.02em] text-[var(--pure-white)]"><span aria-hidden="true" className="tabular-nums text-[var(--cool-steel)]">{i + 1}</span>{title}</h3>
              <p className="mt-2 max-w-[48ch] pl-7 text-pretty leading-7 text-[#b7c1d2]">{text}</p>
            </li>
          ))}
        </ol>
        <figure className="mt-10 lg:mt-0">
          <div className="rounded-[3px] p-4 sm:p-10" style={onGround(on)}>
            <Picture shot={{ src: forms.wide.src, size: [2000, 2970], alt: "The complete form: patient information, eye examination, clinical notes, medication and the button that downloads the report", narrow: { src: forms.narrow.src, size: [1091, 3857] } }} className="rounded-[3px]" />
          </div>
          <figcaption className="mt-3 text-sm leading-6 text-[#aab5c7]">The clinic’s real form, captured empty. No patient information appears on this page.</figcaption>
        </figure>
      </div>
    </Section>

    <Section name="Nine examinations, both eyes">
      <div className="overflow-hidden rounded-[3px]" style={onGround(on)}>
        <table className="w-full table-fixed text-center text-sm leading-6 sm:text-[15px]">
          <caption className="sr-only">The examinations in the form, each with a place for the left and the right eye</caption>
          <thead><tr>{["Left eye", "Examination", "Right eye"].map((name) => <th key={name} scope="col" className="py-3 font-medium text-[var(--soft)]">{name}</th>)}</tr></thead>
          <tbody>{examinations.map((name) => <tr key={name} className="border-t border-[var(--line)]"><td className="py-2.5 text-[var(--soft)]"><span aria-label="to be filled in">–</span></td><th scope="row" className="font-medium">{name}</th><td className="text-[var(--soft)]"><span aria-label="to be filled in">–</span></td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-5 max-w-[60ch] text-pretty leading-7 text-[#b7c1d2]">Left and right sit side by side, as they do in an examination. The Tab key moves from one finding to the next, so the table can be filled in without the mouse.</p>
    </Section>

    <Section name="Two reports from one entry" wide>
      <div className="grid gap-8 rounded-[3px] p-5 sm:grid-cols-2 sm:p-10 lg:gap-16 lg:p-16" style={onGround(on)}>
        {reports.map(({ title, text, src, alt }) => (
          <figure key={title}>
            <Picture shot={{ src, size: [1240, 1754], alt }} className="shadow-[0_18px_44px_-18px_rgb(20_38_58/.35)]" />
            <figcaption className="mt-5"><strong className="block text-lg font-medium">{title}</strong><span className="text-[var(--soft)]">{text}</span></figcaption>
          </figure>
        ))}
      </div>
    </Section>

    <Section name="Why it has no server">
      <Prose>
        <p>The form, the Word document and the print layout are all produced in the browser, on the clinic’s own computer. The details of an examination are not sent anywhere, and they are gone when the page is closed. The report is the only copy that stays.</p>
        <p>For a tool with one job, that was the sound choice. There is no patient database to protect, and nothing to maintain between two visits. It also sets a clear limit: this is a way to write reports, not an archive to search.</p>
      </Prose>
    </Section>

    <Section name="Two outputs, two methods">
      <Prose>
        <p>A Word file and a printed page look alike but work differently. The Word report is built as a real document with a real table, so the clinic can still edit it. The print version is a separate layout of the same data, set for A4.</p>
        <p>Both read from one set of answers. A correction in the form therefore reaches both.</p>
      </Prose>
    </Section>

    <Section name="What the clinic has now">
      <Prose><p>A report that is finished when the examination has been entered. Every one has the same headings in the same order, and nobody sets up a table for it.</p></Prose>
    </Section>
  </>,
  technologies: [["Next.js and React", "The form and its live state"], ["JavaScript and CSS", "The interface and the print layout"], ["DOCX generation", "Builds the editable Word report"]],
  limits: ["It documents an examination. It does not interpret findings or suggest a diagnosis.", "The clinician remains responsible for everything written in the report.", "We make no claims about medical outcomes or time saved."],
  services: ["forward-deployed-ai-engineering", "business-process-automation", "custom-software-development"],
  related: ["momentum-international", "mediguide-ai"],
  application: "BusinessApplication",
  contact: { name: "Is there a document you keep rebuilding?", text: "Send us an empty template of it and tell us who fills it in. We will show you what the form behind it could look like." },
};
