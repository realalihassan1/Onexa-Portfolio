export type ProjectMedia =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; alt: string; /** Image shown until the video starts. */ poster?: string };

/**
 * Real screenshots and videos for the project placeholders.
 *
 * 1. Put the file in public/projects, for example public/projects/visionary-main.jpg
 * 2. Add a line below using the slot's name. A slot without a line keeps its placeholder.
 *
 *   "visionary-main": { type: "image", src: "/projects/visionary-main.jpg", alt: "ONEXA Visionary main window" },
 *   "momentum-main": { type: "video", src: "/projects/momentum-main.mp4", poster: "/projects/momentum-main.jpg", alt: "Reviewing extracted survey data" },
 *
 * Every slot is 16:10 (1600 × 1000 or larger works well). Other shapes are cropped from the bottom and sides.
 *
 * Slots, each with -main, -detail-1 and -detail-2:
 * visionary, alaya, cuibex, face-recognition, momentum, insight, mediguide, finwise, onegpt
 */
export const projectMedia: Record<string, ProjectMedia | undefined> = {
  "visionary-main": { type: "image", src: "/projects/visionary/interface.webp", alt: "ONEXA Visionary interface: system gauges and status on the left, and the face model listening" },
  "visionary-detail-1": { type: "video", src: "/projects/visionary/start-up.mp4", poster: "/projects/visionary/start-up.webp", alt: "Recording of ONEXA Visionary starting up, with the face model forming" },
  "visionary-detail-2": { type: "image", src: "/projects/visionary/command.webp", alt: "ONEXA Visionary command panel, with a drop area for files and a field for commands or questions" },
};
