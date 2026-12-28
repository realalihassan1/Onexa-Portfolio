import { clamp } from "../shapes";

/** Three scenes: 0 fragmented knowledge, 1 one centralized intelligence, 2 intelligence for the organization. */
export const LAST = 2;
/** Where each scene rests, in screens scrolled since the project began. */
export const steps = [0, 1.6, 3];

/** The scene on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  const k = screensIn >= steps[1] ? 1 : 0;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.14) / 0.72);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}
/** True while the pale ground is behind the controls. */
export const pale = (step: number) => step < 0.6;

export const words = {
  full: "ONEXA Personalized Intelligence",
  opening: "The knowledge exists. It is just not in one place.",
  contrast: ["A generic assistant starts from zero.", "OPI starts from your organization."],
  caption: "A drawing of how OPI is designed to work, not a screen from the application.",
  end: ["Your Organization.", "One Intelligence Layer."],
};

/** How a question becomes an answer that knows the organization. */
export const phases = [
  { name: "Organizational knowledge", text: "Documents and internal business records stop being separate places. They lie in one layer that can be asked." },
  { name: "Retrieval (RAG)", text: "A question first finds the passages that belong to it. This is Retrieval-Augmented Generation." },
  { name: "Contextual memory", text: "What was said before stays close, so the next question can build on the last one." },
  { name: "Large Language Model", text: "The model reads the question together with those passages, not the question alone." },
  { name: "Conversation", text: "The answer returns in plain language, about your organization rather than about the world in general." },
] as const;
