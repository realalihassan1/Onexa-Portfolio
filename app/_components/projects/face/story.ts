import { clamp } from "../shapes";

/** Steps: 0 the face, 1 the problem, 2 its structure, 3 the blink, 4 the recording, 5 the enrolled, 6 the register, 7 the project. */
export const LAST = 7;
/** Where each step rests, in screens scrolled since the project began. */
export const steps = [0, 0.9, 1.8, 2.75, 3.75, 4.75, 5.55, 6.45];

/** The step on screen: rests at each whole number, then moves on to the next. */
export function toStep(screensIn: number) {
  let k = 0;
  while (k < LAST - 1 && screensIn >= steps[k + 1]) k++;
  const t = clamp(((screensIn - steps[k]) / (steps[k + 1] - steps[k]) - 0.2) / 0.62);
  return k + t * t * t * (t * (t * 6 - 15) + 10);
}

const folder = "/projects/face-recognition";
export const media = {
  video: `${folder}/recording.mp4`, poster: `${folder}/recording.webp`, portrait: `${folder}/portrait.webp`,
  roster: `${folder}/roster.webp`, session: `${folder}/session.webp`, counts: [0, 1, 2].map((n) => `${folder}/count-${n}.webp`),
};

/** The parts a visitor can point out. Numbered from 1; 0 is the rest of the face. */
export const regions = ["Brow", "Eyes", "Nose", "Mouth", "Jaw"] as const;

/** What the software shows on a face, in its own words and colours, and when that happens in the recording. */
export const states = [
  { name: "Verifying…", color: "#7f8ea8", at: 0.1, hold: 0.55, text: "A face is found and framed." },
  { name: "please blink", color: "#ef9a10", at: 0.8, hold: 1.7, text: "A match is found. A blink is still needed." },
  { name: "marked", color: "#22b861", at: 2.6, hold: 4.4, text: "The blink is seen and attendance is recorded." },
] as const;
/** Seconds into the recording at which the first and the second person are marked. */
export const marks = [2.23, 2.57];

/** The row of the captured roster that the followed face belongs to, and where the rows lie, as parts of its height. */
export const ROW = 4;
export const rowAt = (row: number) => (320 + row * 46.8 - 226) / 474;

export const words = {
  title: ["Face", "Recognition"],
  problem: { title: "Who is here today?", text: "Traditional attendance means identifying people one by one and writing every record by hand. It is repetitive, and it takes time." },
  structure: { title: "A face has a structure.", text: "Computer vision can read it as points in space. Together they describe the brow, eyes, nose, mouth and jaw in a form that can be compared.", note: "Illustration of facial landmarks on a sculpted model. It is nobody’s portrait." },
  blink: { title: "Then it asks for a blink.", text: "The software measures how open each eye is and counts blinks. Recognising a face is not enough: attendance waits until a blink is seen." },
  recording: { title: "Found, matched, marked.", note: "Recording of the software. Names are hidden." },
  enrolled: { title: "One face among the enrolled.", text: "Students are enrolled by face. When the camera recognises one of them, that student is the one marked present." },
  register: { title: "The register keeps itself.", text: "Start a session, set when late begins and open the camera. The count follows as each student is marked.", note: "The software’s own screens. Names and student numbers are hidden." },
  solution: "A computer vision-based application that explores facial identification for automated identity verification and attendance recording.",
};

/** The face at each step: the point looked at, its place on screen (-1 to 1), size, turn and tilt; the main light's direction and strength; the light from behind. */
export type Shot = { on: [number, number, number]; at: [number, number]; size: number; turn: number; tilt: number; key: [number, number, number]; light: number; rim: number };
const shot = (on: Shot["on"], at: Shot["at"], size: number, turn: number, tilt: number, key: Shot["key"], light: number, rim: number): Shot => ({ on, at, size, turn, tilt, key, light, rim });
const O: Shot["on"] = [0, 0, 0.2], EYE: Shot["on"] = [0.74, 0.74, 0.35];

/** At steps 5 and 6 the face takes its place among the others instead, as worked out in Recognition.tsx. */
export const shots: Record<"desktop" | "stacked" | "sideways", Shot[]> = {
  desktop: [
    shot(O, [0.44, -0.04], 1.17, -0.52, 0.04, [-0.75, 0.5, 0.42], 1, 0.7),
    shot(O, [-0.46, 0], 1.3, 1.42, 0, [0.1, 0.5, -0.9], 0.16, 1.5),
    shot(O, [0.4, -0.05], 1.2, -0.2, 0.02, [-0.5, 0.55, 0.65], 0.6, 0.6),
    shot(EYE, [0.46, 0.04], 3.8, -0.12, 0.02, [0.55, 0.6, 0.55], 0.9, 0.15),
    shot(O, [0.3, 0], 0.9, 0.2, 0.05, [-0.6, 0.5, 0.5], 0, 0),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [-0.46, -0.05], 1.2, 0.4, 0.03, [0.85, 0.35, 0.3], 1, 0.9),
  ],
  stacked: [
    shot(O, [0, 0.4], 0.6, -0.45, 0.04, [-0.75, 0.5, 0.42], 1, 0.7),
    shot(O, [-0.1, 0.32], 0.8, 1.42, 0, [0.1, 0.5, -0.9], 0.16, 1.5),
    shot(O, [0, 0.36], 0.66, -0.2, 0.02, [-0.5, 0.55, 0.65], 0.6, 0.6),
    shot(EYE, [0, 0.34], 2.3, -0.3, 0.02, [-0.8, 0.5, 0.4], 0.95, 0.4),
    shot(O, [0, 0.34], 0.6, 0.2, 0.05, [-0.6, 0.5, 0.5], 0, 0),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [0, 0.4], 0.62, 0.4, 0.03, [0.85, 0.35, 0.3], 1, 0.9),
  ],
  sideways: [
    shot(O, [0.45, -0.14], 0.96, -0.5, 0.04, [-0.75, 0.5, 0.42], 1, 0.7),
    shot(O, [0.35, -0.1], 1.05, 1.42, 0, [0.1, 0.5, -0.9], 0.16, 1.5),
    shot(O, [0.45, -0.14], 0.96, -0.2, 0.02, [-0.5, 0.55, 0.65], 0.6, 0.6),
    shot(EYE, [0.5, -0.04], 3.4, -0.3, 0.02, [-0.8, 0.5, 0.4], 0.95, 0.4),
    shot(O, [0.45, 0], 0.9, 0.2, 0.05, [-0.6, 0.5, 0.5], 0, 0),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [0, 0], 1, 0, 0, [-0.6, 0.55, 0.6], 1, 0.5),
    shot(O, [0.5, -0.14], 0.96, -0.4, 0.03, [-0.85, 0.35, 0.3], 1, 0.9),
  ],
};
