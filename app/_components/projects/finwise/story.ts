import { clamp } from "../shapes";

/** Three scenes: 0 the financial world, 1 intelligence in action, 2 the final reveal. */
export const LAST = 2;
/** Where each scene rests, in screens scrolled since the project began. */
export const steps = [0, 1.4, 2.7];

/** The scene on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  const k = screensIn >= steps[1] ? 1 : 0;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.16) / 0.68);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

/** One month, as recorded in FinWise, in the three stages of its answer. Every figure and the quotation are from that record. */
export const phases = [
  { name: "The question", title: "A month, in figures.", text: "Income, expenses, savings and one goal. This month, the goal is a vacation.",
    rows: [["Monthly income", "4,000"], ["Total expenses", "1,150"], ["Current savings", "0"]] },
  { name: "The calculation", title: "First, exact arithmetic.", text: "Python works out the totals and ratios, so the language model receives finished numbers.",
    rows: [["Remaining", "2,850"], ["Expense ratio", "28.75%"], ["Savings ratio", "0%"]] },
  { name: "The explanation", title: "Then, plain words.", text: "“Your expense ratio is 28.75%, indicating that you are spending a relatively small portion of your income on expenses.”",
    rows: [["", ""], ["Expense ratio", "28.75%"], ["", ""]] },
] as const;

const folder = "/projects/finwise";
/** The two screens, in their own units. */
export const WIDE = [1080, 690] as const;
export const shots = {
  form: { wide: `${folder}/form.webp`, narrow: `${folder}/form-narrow.webp`, tall: 900, alt: "The FinWise form with one month: income 4,000, savings 0, the goal Vacation and the first expenses, beside a live snapshot" },
  review: { wide: `${folder}/review.webp`, narrow: `${folder}/review-narrow.webp`, tall: 1160, alt: "The FinWise review of that month: totals, an educational health score of 80 out of 100, ratios and a summary in words" },
  page: `${folder}/page.webp`,
};
/** What the frame shows at each stage: the enlargement and the point it turns to, in per cent; then the middle of the part on a narrow screen. */
export const views = [
  { shot: "form", zoom: 1, at: [0, 0], narrow: 256 },
  { shot: "review", zoom: 1, at: [0, 0], narrow: 700 },
  { shot: "review", zoom: 2.02, at: [100, 97], narrow: 1052 },
] as const;

export const words = {
  opening: ["Financial information.", "Clearer understanding."],
  end: ["Complex information.", "Intelligent interpretation.", "Clearer understanding."],
  caution: "An educational prototype. It offers information, not financial advice.",
};

/** The characters on the ten drums; a comma or a point shares the drum of the figure before it. */
const title = [..."FINWISE AI"];
export function figure(value: string) {
  const cells = value.match(/\d[.,]?|%/g) ?? [];
  return [...Array.from({ length: 10 - cells.length }, () => ""), ...cells];
}
/** What the drums show at each of their five stops, in the rows above, on and below the middle. */
export const stops: string[][][] = [[[], title, []], ...phases.map((phase) => phase.rows.map(([, value]) => figure(value))), [[], [], []]];
