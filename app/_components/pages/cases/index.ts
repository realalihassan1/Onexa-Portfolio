import { alaya } from "./alaya";
import { cuibex } from "./cuibex";
import { face } from "./face";
import { finwise } from "./finwise";
import { insight } from "./insight";
import { mediguide } from "./mediguide";
import { momentum } from "./momentum";
import { opi } from "./opi";
import type { CaseStudy } from "./types";
import { visionary } from "./visionary";

/** The case studies by address. Each belongs to the project with the same slug in projectsData.ts. */
export const cases: Record<string, CaseStudy> = {
  "onexa-visionary": visionary,
  "alaya-eye-care": alaya,
  "cuibex-crm": cuibex,
  "face-recognition": face,
  "momentum-international": momentum,
  "insight-crm": insight,
  "mediguide-ai": mediguide,
  "finwise-ai": finwise,
  "onexa-personalized-intelligence": opi,
};
