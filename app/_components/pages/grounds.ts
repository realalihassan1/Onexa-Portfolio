import type { Ground } from "./parts";

/** Each project's ground, taken from its own part of the Project Universe. Keyed by project id. */
export const grounds: Record<string, Ground> = {
  visionary: { ground: "#0d121c", ink: "#f8faff", soft: "#a9b4c7", line: "rgb(210 166 80 / 45%)" },
  "alaya-eye-care": { ground: "#e6ebed", ink: "#14263a", soft: "#435668", line: "rgb(20 38 58 / 20%)" },
  "cuibex-crm": { ground: "#0b1a30", ink: "#f8faff", soft: "#b9c6d8", line: "rgb(248 211 74 / 55%)" },
  "face-recognition": { ground: "#1b1a17", ink: "#f4f1eb", soft: "#b4b1ab", line: "rgb(244 241 235 / 24%)" },
  "momentum-international": { ground: "#efe9dd", ink: "#22211e", soft: "#5a554b", line: "rgb(34 33 30 / 20%)" },
  insight: { ground: "#ff8058", ink: "#1c0d06", soft: "#401b0c", line: "rgb(28 13 6 / 32%)" },
  "mediguide-ai": { ground: "#f4ecdf", ink: "#14263a", soft: "#475b6d", line: "rgb(20 38 58 / 20%)" },
  "finwise-ai": { ground: "#0f2022", ink: "#ece7d8", soft: "#a9bbb4", line: "rgb(99 194 155 / 45%)" },
  opi: { ground: "#d3d6d3", ink: "#14171c", soft: "#3a414a", line: "rgb(20 23 28 / 22%)" },
};
