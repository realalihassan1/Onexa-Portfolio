import { clamp } from "../shapes";

/** Steps: 0 the project, 1 the paperwork, 2 the upload, 3 the reading, 4 answers and headings, 5 the record, 6 the review, 7 Excel, 8 the conclusion. */
export const LAST = 8;
/** Where each step rests, in screens scrolled since the project began. */
export const steps = [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.45, 6.45, 7.3];

/** The step on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  let k = 0;
  while (k < LAST - 1 && screensIn >= steps[k + 1]) k++;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.2) / 0.62);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}
/** While the record rests on screen, 0 to 1. Narrow screens use it to travel along the columns. */
export const alongRecord = (screensIn: number) => clamp((screensIn - steps[4] - 0.7) / (steps[5] + 0.24 - steps[4] - 0.7));

/** The ground at each step, and the steps at which it is dark. */
export const grounds = [[239, 233, 221], [31, 30, 28], [231, 223, 208], [239, 233, 221], [239, 233, 221], [239, 233, 221], [42, 41, 39], [244, 240, 231], [231, 223, 208]] as const;
export const dark = (step: number) => { const near = Math.round(step); return near === 1 || near === 6; };

const folder = "/projects/momentum";
export const media = { print: `${folder}/form-print.webp`, ink: `${folder}/form-ink.webp`, logo: `${folder}/logo.webp`, sheet: `${folder}/export.webp` };
/** Screens of the software. The narrow ones are the same screens on a narrow window. */
export type Screen = { wide: string; narrow: string; alt: string };
const screen = (name: string, alt: string): Screen => ({ wide: `${folder}/${name}.webp`, narrow: `${folder}/${name}-narrow.webp`, alt });
export const WIDE = [1152, 720] as const, NARROW = [560, 640] as const;
export const upload = screen("pages", "Upload Photo screen: the front and back of a sample form are added, and the document is ready to process");

export type Box = [x: number, y: number, width: number, height: number];
/** Where the first uploaded page lies on the upload screen. */
export const thumbnail = { wide: [157, 323, 124, 176] as Box, narrow: [218, 339, 124, 176] as Box };

/** The illustrated form, in its own units. */
export const FORM = [1240, 1754] as const;
/** Height of an answer's space on it. */
export const ANSWER = 78;
type Field = {
  label: string;
  /** The typed value. Empty where the handwriting cannot be read. */
  value: string;
  /** Place of the answer on the form: left, top and width. */
  on: [number, number, number];
  /** Share of the record's width. */
  share: number;
  /** Place of the same field on the software's review screen. */
  wide: Box; narrow: Box;
};
const field = (label: string, value: string, on: Field["on"], share: number, wide: [number, number], narrow: number): Field => ({ label, value, on, share, wide: [wide[0], wide[1], wide[0] === 74 ? 494 : 478, 42], narrow: narrow === 163 ? [54, 163, 452, 42] : [70, narrow, 420, 42] });
export const fields: Field[] = [
  field("Shop name", "Sample Shop", [90, 330, 660], 9.2, [90, 366], 454),
  field("Unit number", "000-A", [810, 330, 340], 6.2, [74, 163], 163),
  field("Nature of business", "Sample trade", [90, 470, 660], 9.2, [584, 366], 542),
  field("Ownership status", "Tenant", [810, 470, 340], 8, [584, 454], 718),
  field("Occupant name", "Sample Occupant", [90, 610, 1060], 11.4, [90, 454], 630),
  field("Area", "100 sq ft", [90, 800, 330], 7.2, [90, 718], 1158),
  field("Stories", "1", [460, 800, 300], 6, [90, 894], 1510),
  field("Rooms", "2", [820, 800, 330], 5.8, [584, 894], 1598),
  field("Water connection", "Yes", [90, 990, 330], 8.2, [584, 1070], 1950),
  field("Electricity connection", "Yes", [460, 990, 300], 8.2, [584, 1158], 2126),
  field("Sewerage connection", "", [820, 990, 330], 8.2, [90, 1246], 2214),
  field("Customers daily", "10", [90, 1180, 510], 7.4, [584, 1334], 2478),
  field("Workers", "1", [640, 1180, 510], 6.6, [90, 1422], 2566),
];

/** What an employee can do with a record, each with its own screen. */
export const controls: { name: string; text: string; screen: Screen }[] = [
  { name: "Check", text: "Every extracted value opens in an editable field.", screen: screen("review", "Property review screen: extracted sample values in editable fields, to be checked before saving") },
  { name: "Correct", text: "Here, the answer that could not be read is typed in.", screen: screen("correct", "The sewerage field selected, with a value typed in by hand") },
  { name: "Add or remove", text: "Add an owner or a renter to a property, or take one out.", screen: screen("add", "A second owner added to the same property, with a button to remove it") },
  { name: "Manage", text: "Search, edit, delete and restore saved properties.", screen: screen("saved", "Saved Properties: sample records with search, export, edit and delete, and Deleted Records below") },
];

/** The exported workbook, as captured, and where its groups of columns begin. */
export const SHEET = [3618, 472] as const;
export const groups = [{ name: "Business", at: 0, to: 1970 }, { name: "Premises", at: 1970, to: 3079 }, { name: "Connections", at: 3079, to: 3618 }];

/** Rows being copied by hand in the second step. The slip in the first one is put right. */
export const copied = [["Sample Shop A", "000-A", "Sample trade", "Tenant"], ["Sample Shop B", "000-B", "Sample trade", "Tenant"], ["Sample Shop C", "000-C", "Sample trade", "Tenant"]];
export const slip = "Sample Shpo";

export const words = {
  title: ["Momentum", "International"],
  line: "From physical documentation to intelligent data.",
  manual: { title: ["Written by hand.", "Typed by hand."], text: "Survey answers were collected on paper forms, then copied into Excel one value at a time. Every entry, correction and report meant more of the same work." },
  upload: { title: "It starts with a photo of the form.", text: "Employees upload photos or PDFs of a completed form. Front and back pages stay together as one document.", note: "The software’s own screen, with a sample form." },
  read: { title: "Gemini reads the page.", text: "The Google Gemini API looks for the answer to each heading. It is told not to guess: an answer it cannot read clearly is left blank for a person to check.", note: "An illustrated form with sample answers." },
  match: { title: "Every answer goes to its own heading.", text: "Handwriting becomes a typed value. The one that could not be read stays empty." },
  record: { title: "Thirteen fields, one record.", text: "Headings become columns and the form becomes a row. The next form is the next row." },
  review: { title: "People have the final say.", text: "Nothing becomes a saved record until an employee saves it." },
  excel: { title: "Then it is ready for Excel.", text: "Saved records are exported into the company’s own workbook layout, ready for reporting and further analysis.", note: "A real export of sample records." },
  end: { title: "Paper in. Records out.", text: "A custom system that turns completed survey forms into structured records, which employees review, manage and export." },
};
export const workflow = ["Forms are collected", "Photos are uploaded", "Gemini reads them", "Fields are filled in", "Employees review", "Records are managed", "Excel is exported"];
