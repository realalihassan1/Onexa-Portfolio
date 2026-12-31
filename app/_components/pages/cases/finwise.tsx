import { grounds } from "../grounds";
import { onGround, Picture, Plate, Points, Prose, Section } from "../parts";
import type { CaseStudy } from "./types";

const folder = "/projects/finwise";
const on = grounds["finwise-ai"];
const sums = [["Remaining", "4,000 − 1,150", "2,850"], ["Expense ratio", "1,150 ÷ 4,000", "28.75%"], ["Savings ratio", "Savings of 0", "0%"]];

export const finwise: CaseStudy = {
  title: "FinWise AI: Monthly Budget Explained",
  description: "FinWise AI reviews one month of income, expenses and savings. Python calculates every figure, and a language model explains them in plain words.",
  lede: "One month of money, calculated by code and explained by AI.",
  opening: <Picture first shot={{ src: `${folder}/start.webp`, size: [1600, 1000], alt: "FinWise AI’s opening screen: Understand where your money goes" }} className="rounded-[3px]" />,
  facts: [["Made by", "ONEXA"], ["Type", "Example project"], ["Input", "One month and one goal"], ["Output", "Summary, priorities, next month"]],
  flow: { name: "From one month to a plan", steps: [
    ["person", "A month is entered", "Income, expenses, savings and one goal."],
    ["code", "Python calculates", "Every total and every ratio."],
    ["ai", "A model explains", "It receives finished numbers only."],
    ["result", "A review to read", "A summary, priorities and the next month."],
  ] },
  body: <>
    <Section name="Language models are poor accountants">
      <Prose>
        <p>Ask a language model to add up a budget and it may answer fluently with the wrong total. Ask a spreadsheet and the total is right, but nobody explains what it means.</p>
        <p>FinWise gives each of them the job it is good at.</p>
      </Prose>
    </Section>

    <Section name="First, a month in figures" wide>
      <Plate on={on} shot={{ src: `${folder}/form.webp`, size: [1800, 1150], alt: "A month entered in FinWise: income 4,000, savings 0, the goal Vacation and the first expenses, beside a live snapshot", narrow: { src: `${folder}/form-narrow.webp`, size: [840, 1800] } }} caption="Income, savings, expenses by category, and one goal. The snapshot beside the form updates before any AI is involved." />
    </Section>

    <Section name="Then, exact arithmetic" wide>
      <div className="rounded-[3px] px-5 py-3 sm:px-10 sm:py-6 lg:px-14 lg:py-10" style={onGround(on)}>
        <table className="w-full text-left">
          <caption className="sr-only">The figures Python calculates for the sample month</caption>
          <thead className="sr-only"><tr><th scope="col">Figure</th><th scope="col">Calculation</th><th scope="col">Result</th></tr></thead>
          <tbody>{sums.map(([name, how, result]) => <tr key={name} className="border-t border-[var(--line)] first:border-t-0"><th scope="row" className="py-5 pr-4 align-baseline font-normal text-[var(--soft)] lg:text-lg">{name}</th><td className="hidden py-5 pr-4 align-baseline tabular-nums text-[var(--soft)] sm:table-cell lg:text-lg">{how}</td><td className="py-5 text-right align-baseline text-[clamp(1.9rem,5vw,4.4rem)] font-medium leading-none tracking-[-.045em] tabular-nums">{result}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-6 max-w-[64ch] text-pretty leading-7 text-[#b7c1d2]">Python works these out before the language model sees anything. The model receives finished numbers and is asked only to explain them.</p>
    </Section>

    <Section name="Finally, plain words" wide>
      <Plate on={on} shot={{ src: `${folder}/review.webp`, size: [1800, 1150], alt: "The FinWise review of that month: totals, an educational health score of 80 out of 100, ratios and a summary in words", narrow: { src: `${folder}/review-narrow.webp`, size: [840, 2320] } }} caption="The review of the same month, as FinWise showed it." />
      <div className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-14">
        {[["A summary", "What came in, what went out, and what the ratios mean."], ["Priorities", "What deserves attention first, given the goal."], ["Next month", "A plan to try, written for that goal."]].map(([name, text]) => <div key={name} className="border-t border-white/25 pt-5"><h3 className="text-xl font-medium tracking-[-.02em] text-[var(--pure-white)]">{name}</h3><p className="mt-2 max-w-[36ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p></div>)}
      </div>
    </Section>

    <Section name="What it can do"><Points items={["Take one month of income, savings and expenses by category", "Calculate totals and ratios exactly", "Explain the result in plain language as it is written", "Set priorities around one personal goal", "Work with a choice of currencies"]} /></Section>
  </>,
  technologies: [["Python", "Calculates every total and ratio"], ["Streamlit", "The form and the review"], ["Language model API", "Explains the finished figures"]],
  limits: ["It is educational and does not give financial advice.", "It does not connect to a bank account. It knows only what is typed in.", "It looks at one month at a time.", "The health score is an educational indicator, not a credit score."],
  services: ["ai-integration", "business-intelligence"],
  related: ["mediguide-ai", "insight-crm"],
  application: "FinanceApplication",
  contact: { name: "Do your numbers need explaining?", text: "Send us a sample report with invented figures, and tell us who has to understand it. We will show you what code should calculate and what AI could explain." },
};
