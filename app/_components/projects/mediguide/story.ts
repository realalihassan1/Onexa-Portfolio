import { clamp } from "../shapes";

/** Steps: 0 the project, 1 a concern in own words, 2 the same words as details, 3 the form, 4 what is read together, 5 the six-part answer, 6 the guidance, 7 the whole journey, 8 the software, 9 the conclusion. */
export const LAST = 9;
/** Where each step rests, in screens scrolled since the project began. */
export const steps = [0, 1, 2, 2.9, 3.85, 4.8, 5.75, 6.65, 7.5, 8.3];

/** The step on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  let k = 0;
  while (k < LAST - 1 && screensIn >= steps[k + 1]) k++;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.18) / 0.64);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

/** Morning comes between the fourth and the fifth step. */
export const light = (step: number) => step > 4.5;

export const parts = [{ name: "Ask", at: 1, to: 1 }, { name: "Understand", at: 2, to: 3 }, { name: "Process", at: 4, to: 5 }, { name: "Guide", at: 6, to: 7 }, { name: "Software", at: 8, to: 9 }];

/** A concern in everyday words. The marked phrases become the details below, which are the first test case in MediGuide's own documentation. */
export const concern: (string | { say: string; detail: number })[] = [
  { say: "My nose is running", detail: 0 }, "and", { say: "my throat is sore.", detail: 1 }, "It started", { say: "two days ago,", detail: 3 }, "and", { say: "my ear hurts a little", detail: 2 }, "too. Otherwise", { say: "it’s fairly mild.", detail: 4 },
];
export const details = [
  { field: "Symptoms", value: "Runny Nose" },
  { field: "Symptoms", value: "Sore Throat" },
  { field: "Additional symptoms", value: "ear pain" },
  { field: "Duration", value: "1–3 days" },
  { field: "Severity", value: "2 of 10" },
];

const folder = "/projects/mediguide";
export type Shot = { wide: string; narrow: string; alt: string };
const shot = (name: string, alt: string): Shot => ({ wide: `${folder}/${name}.webp`, narrow: `${folder}/${name}-narrow.webp`, alt });

/** The form as captured, in its own units, and where each part of it lies: top and height. */
export const form = shot("form", "The MediGuide AI form with a sample entry: age 25, runny nose, sore throat and ear pain for 1 to 3 days, severity 2 of 10");
export const FORM = { wide: [880, 1500], narrow: [480, 1720] } as const;
export const fields = [
  { name: "How long, how strong", text: "Age and gender, how long it has lasted, and a severity from 1 to 10.", wide: [35, 300], narrow: [35, 500] },
  { name: "Symptoms", text: "25 common symptoms to choose from, and a line for anything the list leaves out.", wide: [372, 280], narrow: [598, 270] },
  { name: "Background", text: "Existing conditions, current medication and notes, in the person’s own words. All optional.", wide: [690, 530], narrow: [906, 530] },
  { name: "Answer language", text: "The answer can be written in any of ten languages, from English and Urdu to Chinese.", wide: [1244, 245], narrow: [1460, 240] },
] as const;

/** What goes to the language model, from the centre outwards. */
export const rings = [
  { name: "The person’s details", text: "Everything entered in the form: symptoms, duration, severity, background and the language for the answer.", arc: "Runny Nose  ·  Sore Throat  ·  ear pain  ·  1–3 days  ·  2 of 10  ·", brief: "Runny Nose  ·  ear pain  ·" },
  { name: "Eight safety rules", text: "They come with every assessment. The model is told it is not a doctor, must never confirm a diagnosis, and must always recommend a qualified professional.", arc: "You are not a doctor  ·  Never a confirmed diagnosis  ·  Say “may” and “could”  ·  Highlight warning signs  ·", brief: "You are not a doctor  ·  Say “may”  ·" },
  { name: "The shape of the answer", text: "Six named parts, always the same, so that every answer can be checked and read in the same way.", arc: "Summary  ·  Possible conditions  ·  Urgency level  ·  Next steps  ·  Questions for a doctor  ·  Warning signs  ·", brief: "Summary  ·  Urgency level  ·  Next steps  ·  Warning signs  ·" },
];

export const answer = [
  { name: "Summary", text: "A short overview of what the person has described." },
  { name: "Possible conditions", text: "What might be relevant, each with its reason. Shown as educational information, never as a confirmed diagnosis." },
  { name: "Urgency level", text: "Low, medium, high or emergency. If the level is missing or unclear, MediGuide uses medium." },
  { name: "Next steps", text: "What the person could sensibly do from here." },
  { name: "Questions for a doctor", text: "Questions worth taking along to an appointment." },
  { name: "Warning signs", text: "Signs that mean help is needed immediately." },
];

/** MediGuide's own fixed wording for each level, word for word. */
export const levels = [
  { name: "Low", says: "Self-care and monitoring may be appropriate.", also: "Consulting a healthcare professional is still recommended." },
  { name: "Medium", says: "The symptoms described warrant professional medical evaluation within a reasonable timeframe.", also: "" },
  { name: "High", says: "Please seek medical attention promptly.", also: "The symptoms described are concerning." },
  { name: "Emergency", says: "Seek emergency medical help immediately.", also: "Do NOT wait — time may be critical." },
];

export const journey = [
  { name: "Ask", text: "A concern, in everyday words", at: 1 },
  { name: "Understand", text: "Clear details, nothing guessed", at: 2 },
  { name: "Process", text: "Read together, within safety rules", at: 4 },
  { name: "Guide", text: "Information that leads to a next step", at: 6 },
];

export const SHOT = { wide: [1600, 1000], narrow: [840, 1050] } as const;
export const screens = [
  { name: "Start", shot: shot("start", "MediGuide AI’s opening screen with its medical disclaimer") },
  { name: "Guidance", shot: shot("guidance", "The AI Health Guidance and Assessment Results sections, with placeholder text where the AI’s answer appears") },
  { name: "Summary", shot: shot("summary", "Assessment Results: urgency level low and a summary of the sample entry") },
  { name: "Possible conditions", shot: shot("conditions", "The Possible Conditions tab, marked as not confirmed diagnoses, with placeholder text") },
  { name: "Next steps", shot: shot("steps", "The Next Steps and Questions tab, with placeholder text") },
  { name: "Warning signs", shot: shot("signs", "The Warning Signs tab, with placeholder text") },
];

export const words = {
  line: "Making health information easier to understand.",
  example: "An example, in everyday words",
  understand: { title: "Everyday words become clear details.", text: "MediGuide asks for a concern in small, familiar pieces. The person fills in each one, so nothing is guessed." },
  form: { title: "One calm page of questions.", note: "The real MediGuide form, filled in with a sample entry." },
  process: { title: "Three things are read together.", text: "MediGuide sends them together to an OpenAI language model." },
  answer: { title: "The answer arrives in six parts.", text: "Each part is checked before it is shown. A missing part is noted; an answer that cannot be read shows an error, never a guess." },
  guide: { title: "And then, what to do next.", note: "MediGuide’s own wording for each level. An AI-generated preliminary assessment for educational purposes only, not a confirmed diagnosis." },
  journey: { title: "From a concern to a next step.", text: "Choose a stage to see it again." },
  product: { title: "MediGuide, as it is.", note: "Real screens with a sample entry. Where the AI’s own answer would stand, they show a placeholder." },
  end: "A human concern becomes understandable information.",
  caution: "An educational prototype. It gives preliminary information only and does not replace a doctor.",
};
