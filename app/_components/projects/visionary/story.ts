/** Words, media and staging for ONEXA Visionary. Its three beats are 0 awakening, 1 purpose, 2 command centre. */

const folder = "/projects/visionary";

/** `cutout` is the face with a transparent background, for browsers without WebGL. `forming` is the recorded start-up and `face` the finished model, both light on black so they can be lit in the scene. They share one framing. */
export const media = { forming: `${folder}/forming.mp4`, face: `${folder}/face.webp`, cutout: `${folder}/face-cutout.webp` };

export const words = {
  first: "ONEXA",
  second: "Visionary",
  problem: "Conventional digital assistants offer limited contextual interaction and lack seamless integration between voice communication, intelligent assistance and visual learning experiences.",
  solution: "An interactive desktop assistant integrating real-time voice processing, conversational intelligence, contextual memory and visual assistance.",
  source: "Panels from the ONEXA Visionary interface",
};

export type Panel = {
  id: string;
  /** Short name, for the tabs on small screens. */
  tab: string;
  title: string;
  text: string;
  /** A crop of the real interface. */
  src: string;
  size: [number, number];
  alt: string;
  /** Where the face turns when this panel is chosen: right and up are positive. */
  gaze: [number, number];
};

export const panels: Panel[] = [
  { id: "voice", tab: "Voice", title: "Speak to it", text: "Real-time voice processing carries the conversation. Microphone and interrupt controls stay within reach.", src: `${folder}/panel-voice.webp`, size: [682, 94], alt: "Microphone active and interrupt buttons", gaze: [0.24, 0.1] },
  { id: "command", tab: "Commands", title: "Give it something to do", text: "Type a command or a question, or hand it a file or folder to work with.", src: `${folder}/panel-command.webp`, size: [666, 486], alt: "Command panel with a drop area for files and a field for commands or questions", gaze: [0.24, -0.08] },
  { id: "systems", tab: "Systems", title: "It lives on the desktop", text: "Live processor and memory readings sit beside the conversation.", src: `${folder}/panel-systems.webp`, size: [586, 548], alt: "Systems panel with CPU and memory gauges", gaze: [-0.24, 0.1] },
  { id: "status", tab: "Status", title: "It shows what it is running", text: "Engine, voice, platform, network and uptime are always in view.", src: `${folder}/panel-status.webp`, size: [586, 550], alt: "Status panel listing uptime, processes, network, Windows platform, Gemini Live engine and Charon voice", gaze: [-0.24, -0.08] },
];

type Shot = { at: [number, number]; scale: number; turn: number };
/** How the face is framed in each beat. `at` runs from -1 to 1, left to right and bottom to top. */
export const shots: Record<"desktop" | "stacked" | "sideways", [Shot, Shot, Shot]> = {
  desktop: [{ at: [0, 0.07], scale: 1.08, turn: 0 }, { at: [0.5, -0.1], scale: 2, turn: -0.2 }, { at: [0, 0.31], scale: 0.79, turn: 0 }],
  stacked: [{ at: [0, 0.27], scale: 0.98, turn: 0 }, { at: [0.26, 0.62], scale: 0.92, turn: -0.16 }, { at: [0, 0.46], scale: 0.62, turn: 0 }],
  sideways: [{ at: [-0.5, -0.02], scale: 1.1, turn: 0.08 }, { at: [-0.62, 0], scale: 1.7, turn: 0.16 }, { at: [-0.77, 0.06], scale: 0.7, turn: 0.1 }],
};
