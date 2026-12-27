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
  "alaya-main": { type: "image", src: "/projects/alaya/interface.webp", alt: "Alaya Eye Care examination report form, empty, with patient information and the eye examination table" },
  "alaya-detail-1": { type: "image", src: "/projects/alaya/examination.webp", alt: "Eye examination table with nine examinations and a column for each eye" },
  "alaya-detail-2": { type: "image", src: "/projects/alaya/report.webp", alt: "The printed report's layout: patient details, eye examination, complaint, diagnosis, plan and medication" },
  "cuibex-main": { type: "image", src: "/projects/cuibex/interface.webp", alt: "CUIBEX CRM lead search with invented companies: search fields, result counts and a map of the businesses found" },
  "cuibex-detail-1": { type: "image", src: "/projects/cuibex/website.webp", alt: "CUIBEX website analysis of an invented company, with the decision, the best-fitting service and quotes from its website" },
  "cuibex-detail-2": { type: "image", src: "/projects/cuibex/email-wide.webp", alt: "CUIBEX email editor with a sample email to an invented company" },
  "face-recognition-main": { type: "image", src: "/projects/face-recognition/recording.webp", alt: "The camera view with two people recognised: green frames around their faces, marked present, with their names covered" },
  "face-recognition-detail-1": { type: "image", src: "/projects/face-recognition/attendance.webp", alt: "Attendance page: start a session, the roster of enrolled students and earlier sessions, with names and numbers covered" },
  "face-recognition-detail-2": { type: "video", src: "/projects/face-recognition/recording.mp4", poster: "/projects/face-recognition/recording.webp", alt: "Recording of two people being framed, asked to blink and marked present" },
};
