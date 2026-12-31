/** The 3D objects a page can show. All but the monogram also stand in the home page's Services and How we work. */
export type ExhibitName = "automation" | "software" | "experience" | "systems" | "leads" | "discover" | "strategy" | "design" | "develop" | "evolve" | "monogram";

/** Where an object stands while one part of the page is being read. */
export type Stop = {
  exhibit: ExhibitName;
  /** Its middle, from -1 (left, bottom) to 1 (right, top) of the stage. */
  at?: [number, number];
  /** Its radius, as a share of the stage's shorter half. */
  size?: number;
  /** Turned around its own axis, in radians. */
  turn?: number;
};

export const accents: Record<ExhibitName, string> = {
  automation: "#00A8FF", software: "#FFB45C", experience: "#A79BFF", systems: "#1677FF", leads: "#4FE3D0",
  discover: "#1677FF", strategy: "#1677FF", design: "#1677FF", develop: "#1677FF", evolve: "#5aa2ff", monogram: "#1677FF",
};

/** The object that stands for each service. */
export const serviceExhibits: Record<string, ExhibitName> = {
  "forward-deployed-ai-engineering": "discover",
  "ai-orchestration": "systems",
  "ai-automation": "automation",
  "ai-agents": "experience",
  "business-process-automation": "strategy",
  "workflow-automation": "develop",
  "custom-software-development": "software",
  "crm-development": "leads",
  "ai-integration": "design",
  "business-intelligence": "evolve",
};
