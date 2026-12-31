import { fields, media, words } from "../../projects/momentum/story";
import { grounds } from "../grounds";
import { onGround, Pairs, Picture, Plate, Points, Prose, Section, type Shot } from "../parts";
import type { CaseStudy } from "./types";

const folder = "/projects/momentum";
const on = grounds["momentum-international"];
const screen = (name: string, alt: string): Shot => ({ src: `${folder}/${name}.webp`, size: [1728, 1080], alt, narrow: { src: `${folder}/${name}-narrow.webp`, size: [840, 960] } });

/** The illustrated form: print and handwriting are two transparent layers on a sheet. */
export function SampleForm({ className = "", first = false }: { className?: string; first?: boolean }) {
  return (
    <div role="img" aria-label="Illustration of a property survey form filled in by hand with sample answers. The sewerage answer cannot be read." className={`relative aspect-[1240/1754] bg-[#fdfbf6] shadow-[0_18px_44px_-18px_rgb(34_33_30/.45)] ${className}`}>
      {[media.print, media.ink].map((src) => (
        // eslint-disable-next-line @next/next/no-img-element -- files are supplied ready-sized
        <img key={src} src={src} alt="" width={1240} height={1754} loading={first ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full" />
      ))}
    </div>
  );
}

export const momentum: CaseStudy = {
  title: "Momentum International: Paper Forms to Excel",
  description: "How ONEXA built software for Momentum International that reads handwritten survey forms with Google Gemini, lets employees check them and exports to Excel.",
  lede: "Software that reads completed paper survey forms, lets employees check every value, and exports the records to Excel.",
  opening: <SampleForm first className="mx-auto w-[min(100%,430px)]" />,
  facts: [["Client", "Momentum International"], ["Type", "Client project"], ["Input", "Photos and PDFs of survey forms"], ["Output", "The company’s own Excel layout"]],
  flow: { name: "From a photo to a row in Excel", steps: [
    ["person", "A form is photographed", "As a JPG, PNG or PDF."],
    ["code", "The file is checked", "And turned upright for reading."],
    ["ai", "Gemini reads the answers", "Doubtful values are flagged, unreadable ones left blank."],
    ["code", "Rules look for mistakes", "They point them out and change nothing."],
    ["person", "An employee saves it", "After checking every value."],
    ["result", "The record is exported", "In the company’s own Excel layout."],
  ] },
  body: <>
    <Section name="Written by hand, typed by hand">
      <Prose>
        <p>Momentum International collected survey answers on paper. Employees then copied every form into Excel, one value at a time. Corrections and reports meant going through the same rows again.</p>
        <p>The paper form could stay. What had to change was everything that happened after it was filled in.</p>
      </Prose>
    </Section>

    <Section name="Let software read, and people decide">
      <Prose>
        <p>We built one place where a form goes in as a photo and comes out as a record. A language model does the reading. An employee does the approving. Nothing is saved until a person saves it.</p>
        <p>The most important rule is a small one: <strong className="font-medium text-[var(--pure-white)]">an answer the model cannot read is left blank.</strong> A blank is easy to spot and quick to fill in. A confident wrong guess is neither.</p>
      </Prose>
    </Section>

    <Section name="How it works" wide>
      <ol className="space-y-16 lg:space-y-24">
        {([
          ["Add the form", "Employees upload JPG, PNG or PDF files. Front and back pages are marked as such and stay together as one document.", screen("pages", "Upload screen with the front and back of a sample form added and the document ready to process")],
          ["Gemini reads the page", "The Google Gemini API looks for the answer to each heading on the form and returns it as a separate value. The values open in editable fields.", screen("review", "Property review screen with sample values from the form in editable fields")],
          ["An employee checks it", "Here the sewerage answer could not be read, so it is typed in by hand. Owners and renters can be added to a property or removed from it.", screen("correct", "The sewerage field selected on the review screen, with a value typed in by hand")],
          ["Manage and export", "Saved properties can be searched, edited, deleted and restored. One button exports them to an Excel workbook.", screen("saved", "Saved Properties with four sample records and buttons to search, export, edit and delete")],
        ] as const).map(([name, text, shot], i) => (
          <li key={name} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
            <div>
              <h3 className="flex gap-4 text-xl font-medium tracking-[-.02em] text-[var(--pure-white)] lg:text-2xl"><span aria-hidden="true" className="tabular-nums text-[var(--cool-steel)]">{i + 1}</span>{name}</h3>
              <p className="mt-3 max-w-[46ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p>
            </div>
            <Plate shot={shot} on={on} />
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm leading-6 text-[#aab5c7]">Real screens of the software, with sample data.</p>
    </Section>

    <Section name="One form becomes one row" wide>
      <div className="grid gap-10 rounded-[3px] p-5 sm:p-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:p-14" style={onGround(on)}>
        <SampleForm className="mx-auto w-full max-w-[420px] self-start" />
        <div>
          <table className="w-full text-left text-[15px] leading-6">
            <caption className="pb-4 text-left text-[var(--soft)]">The sample form, as the software would hold it. The full record has room for more.</caption>
            <thead className="sr-only"><tr><th scope="col">Field</th><th scope="col">Value</th></tr></thead>
            <tbody>
              {fields.map(({ label, value }) => (
                <tr key={label} className="border-t border-[var(--line)]">
                  <th scope="row" className="py-2 pr-4 font-normal text-[var(--soft)]">{label}</th>
                  <td className="py-2 font-medium">{value || <span className="bg-[#9a4f2c] px-2 py-0.5 text-[13px] text-[#fdfbf6]">Left blank, needs a person</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <figure className="mt-10">
        <div tabIndex={0} role="group" aria-label="Exported Excel sheet, scrolls sideways" className="overflow-x-auto rounded-[3px] bg-white [scrollbar-width:thin]" data-lenis-prevent-horizontal>
          <Picture shot={{ src: media.sheet, size: [3618, 472], alt: "Excel sheet exported from the software with rows of sample records under the company’s column headings" }} className="!w-[1900px] max-w-none" />
        </div>
        <figcaption className="mt-3 text-sm leading-6 text-[#aab5c7]">{words.excel.note} {words.excel.text}</figcaption>
      </figure>
    </Section>

    <Section name="What happens to one photo">
      <Pairs ordered items={[
        ["It is checked and turned upright", "The file has to be a real JPG, PNG or PDF. A photo taken sideways is rotated for reading. The original stays untouched."],
        ["The model answers by name", "Every heading on the form has a fixed identifier, and Gemini has to answer with those. Nothing is placed by its position in a list."],
        ["Doubt is marked", "Each value comes with a certainty. Below 80 out of 100 it is flagged, with a short reason for the reviewer."],
        ["Rules look for mistakes", "Code checks the values and points out what looks wrong. It never changes a value by itself."],
        ["A person saves it", "Only then does it become a record that can be searched, edited and exported."],
      ]} />
    </Section>

    <Section name="Decisions that shaped it" wide>
      <ul className="grid gap-x-14 gap-y-10 md:grid-cols-3">
        {[
          ["Keep the paper form", "The software was built around the form and the spreadsheet the company already had."],
          ["Expect a busy service", "Gemini is sometimes slow or overloaded. The software tries up to three times, with growing pauses, and then says clearly that it did not work."],
          ["Protect what is on the page", "Survey forms hold personal details. Identity and phone numbers are removed from error messages before they are logged."],
        ].map(([name, text]) => <li key={name}><h3 className="text-balance text-xl font-medium tracking-[-.02em] text-[var(--pure-white)] lg:text-2xl">{name}</h3><p className="mt-3 max-w-[44ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></li>)}
      </ul>
    </Section>

    <Section name="What Momentum has now">
      <Prose><p>One application for the whole path from photo to spreadsheet. Employees no longer begin with an empty row. They begin with a filled-in record and check it. The Excel layout that the rest of the company knows stayed the same.</p></Prose>
    </Section>

    <Section name="What employees can do">
      <Points items={["Upload photos or PDFs, with front and back pages kept together", "Check and correct every extracted value before it is saved", "Add several owners or renters to one property", "Search, edit, delete and restore saved records", "Export saved records to the company’s workbook layout"]} />
    </Section>
  </>,
  technologies: [["Google Gemini API", "Reads the answers from photos and PDFs"], ["Python and FastAPI", "Run the document processing and the records"], ["Excel export", "Writes records into the company’s own columns"]],
  limits: ["It does not guess. Handwriting that cannot be read has to be completed by a person.", "Every record needs an employee’s review. The software shortens the typing, not the responsibility.", "We give no accuracy or time-saving figures here.", "The screens here show sample data. No real survey information appears on this page."],
  services: ["forward-deployed-ai-engineering", "ai-automation", "business-process-automation", "custom-software-development"],
  related: ["alaya-eye-care", "insight-crm"],
  application: "BusinessApplication",
  contact: { name: "Still typing up paper forms?", text: "Send us a blank copy of your form and the spreadsheet it ends up in. That is enough for a first conversation. Please leave real names and data out." },
};
