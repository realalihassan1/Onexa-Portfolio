import { clamp } from "../shapes";

/**
 * Words, media and staging for Alaya Eye Care.
 * Its steps are 0 the loose paperwork, 1 the software, 2 to 5 the four parts of the form, 6 the finished report.
 * All media was captured from the real software with an empty form, so it holds no patient details.
 */

const folder = "/projects/alaya";

export const words = {
  title: ["Alaya", "Eye Care"],
  problem: "Manual clinical documentation creates unnecessary overhead when recording patient information, examination findings, clinical notes and medication details.",
  solution: "A custom digital platform that structures patient examination documentation and supports automated Word report generation and print\u2011ready layouts.",
  story: "Traditional patient examination paperwork, turned into a structured digital workflow.",
  client: "Alaya Eye Care, Multan",
};

/** The four parts of the form, named and numbered as they are in the software. */
export const parts = [
  { title: "Patient information", text: "Name and age are entered once. The visit date is set automatically." },
  { title: "Eye examination", text: "Nine examinations in one table, with the left and right eye recorded side by side." },
  { title: "Clinical notes", text: "Complaint, diagnosis and plan each have a place of their own." },
  { title: "Medication", text: "Medicines are added one at a time and stay in the order they were written." },
];

export const reports = [
  { title: "Word document", text: "Downloads as an editable .docx file.", src: `${folder}/report-word.webp`, alt: "Empty patient report as a Word document, with the examination table and headings for complaint, diagnosis, plan and medication" },
  { title: "Print layout", text: "The same report, laid out for A4 paper.", src: `${folder}/report-print.webp`, alt: "Empty patient report in the print layout, with patient details, the examination table and headings for notes and medication" },
];

export const mark = `${folder}/mark.webp`;

/** The software's own layouts for wide and narrow screens. Heights are measured in sheet widths. */
export const forms = {
  wide: { src: `${folder}/form.webp`, size: [2000, 2970], parts: [[0.21, 0.388], [0.388, 0.836], [0.836, 1.147], [1.147, 1.307]] },
  narrow: { src: `${folder}/form-phone.webp`, size: [1091, 3857], parts: [[0.371, 1.016], [1.016, 1.919], [1.919, 2.774], [2.774, 3.097]] },
};
export type Form = (typeof forms)["wide"];

/** Page sizes in millimetres; the printed area starts 20 mm in and 68 mm down. */
export const A4 = { width: 210, height: 297, margin: 20, top: 68, content: 170 };
const mm = A4.content / 643;

/**
 * The printed report, cut along its headings. `from` and `to` are millimetres down the page and `at` is where the image starts.
 * `loose` is how far each strip lies from its place: across, down (in sheet widths), towards the viewer (px) and turned (degrees).
 */
export const strips: { src: string; size: [number, number]; at: number; from: number; to: number; loose: [number, number, number, number] }[] = [
  { src: `${folder}/slip-patient.webp`, size: [1929, 135], at: 68, from: 62, to: 81.5, loose: [-0.13, -0.22, 60, -4] },
  { src: `${folder}/slip-examination.webp`, size: [1929, 670], at: 68 + 50 * mm, from: 81.5, to: 139.9, loose: [0.05, -0.12, 0, 3.4] },
  { src: `${folder}/slip-complaint.webp`, size: [1929, 139], at: 68 + 273.4 * mm, from: 139.9, to: 152.4, loose: [-0.16, 0.02, 120, -7] },
  { src: `${folder}/slip-diagnosis.webp`, size: [1929, 139], at: 68 + 320.4 * mm, from: 152.4, to: 164.8, loose: [0.12, 0.1, 40, 5] },
  { src: `${folder}/slip-plan.webp`, size: [1929, 139], at: 68 + 367.4 * mm, from: 164.8, to: 177.2, loose: [-0.09, 0.2, 170, -3.5] },
  { src: `${folder}/slip-medication.webp`, size: [1929, 140], at: 68 + 414.4 * mm, from: 177.2, to: 191, loose: [0.13, 0.29, 90, 6] },
];

/** Screens of scrolling at which each step begins. */
export const steps = [0, 1, 1.9, 2.5, 3.1, 3.7, 4.7];
export const LAST = steps.length - 1;

/** Screens scrolled within the project, as a step. Rests at each whole step. */
export function toStep(screens: number) {
  let k = 0;
  while (k < LAST - 1 && screens >= steps[k + 1]) k++;
  const t = clamp(((screens - steps[k]) / (steps[k + 1] - steps[k]) - 0.2) / 0.62);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

/** How the sheet is held. The point `anchor` sheet-widths down its middle sits at x, y on the screen. */
export type Hold = { x: number; y: number; width: number; anchor: number; rx: number; ry: number; rz: number };

/** Every step's framing for a screen of this size, in pixels. */
export function holds(width: number, height: number, form: Form): Hold[] {
  const wide = width >= 1024;
  const sideways = !wide && height < 520 && width > height;
  // The part of the screen that belongs to the sheet.
  const box = wide ? { left: width * 0.34, right: width * 0.95, top: 104, bottom: height - 104 }
    : sideways ? { left: width * 0.5, right: width * 0.96, top: 84, bottom: height - 60 }
      : { left: 16, right: width - 16, top: 88, bottom: height * (height < 700 ? 0.48 : 0.53) };
  const across = box.right - box.left;
  const down = box.bottom - box.top;
  const x = (box.left + box.right) / 2;
  const y = (box.top + box.bottom) / 2;
  const flat = { rx: 0, ry: 0, rz: 0 };
  const looseWidth = wide ? Math.min(width * 0.41, height * 0.74) : sideways ? down * 0.92 : Math.min(across * 0.72, down * (height < 900 ? 0.56 : 0.72));
  const looseX = wide ? width * 0.715 : x;
  return [
    { x: looseX, y: wide || sideways ? y + 10 : box.top + looseWidth * 0.62, width: looseWidth, anchor: 0.62, rx: 14, ry: -16, rz: 2 },
    { x: wide ? width * 0.71 : x, y: box.top + (wide ? 24 : 0), width: wide ? Math.min(width * 0.5, height * 0.92) : Math.min(across * 0.86, 520), anchor: 0, rx: 9, ry: wide ? -17 : -9, rz: wide ? 2.5 : 1.5 },
    ...form.parts.map(([from, to]) => ({ x, y, width: Math.min(across, down / (to - from)), anchor: (from + to) / 2, ...flat })),
    { x, y: -height * 0.75, width: across * 0.8, anchor: 1.2, ...flat },
  ];
}
