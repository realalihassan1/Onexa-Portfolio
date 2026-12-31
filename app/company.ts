/** Who ONEXA is. Every page, the footer and the structured data take these facts from here. */
export const company = {
  name: "ONEXA",
  positioning: "ONEXA is a Forward Deployed AI Engineering company specializing in AI orchestration, intelligent automation and custom software engineering.",
  location: "Based in Lahore, Pakistan, ONEXA works with businesses worldwide to engineer intelligent software and AI-powered solutions.",
  founded: "2026",
  city: "Lahore",
  place: "Lahore, Pakistan",
  email: "itsah.onexa@gmail.com",
  linkedin: "https://www.linkedin.com/company/onexa1-ai/",
} as const;

export type Founder = {
  /** Its place on the founders page: /founders#<id>. */
  id: string;
  name: string;
  role: string;
  linkedin: string;
  /** Shown until there is a photograph. */
  initials: string;
  /** A portrait of about 1200 × 1500 in public/founders. Its path here replaces the initials. */
  photo?: string;
  summary: string;
  biography: string[];
  focus: string[];
};

/**
 * The founding partners, who started ONEXA together: always the same title for both. Only what they state publicly themselves: Ali Hassan's own professional headline,
 * and the code both publish on GitHub. Dates, employers and degrees are left out until they supply them.
 */
export const founders: Founder[] = [
  {
    id: "ali-hassan",
    name: "Ali Hassan",
    role: "Co-Founder & CEO",
    linkedin: "https://www.linkedin.com/in/realalihassan/",
    initials: "AH",
    summary: "Business automation and AI orchestration: agents, language models and the services that connect them.",
    biography: [
      "Ali Hassan started ONEXA together with Hamza Adeel and leads the company as Co-Founder & CEO. The focus is business automation and AI orchestration: deciding which part of a task belongs to a language model, which to code, and how the two work together.",
      "That covers AI agents, large and small language models, retrieval-augmented generation (RAG), and the FastAPI services that connect them to a business. Code Ali Hassan has published includes a CRM for lead research, a voice assistant, and assistants that answer from documents.",
    ],
    focus: ["Business automation", "AI orchestration", "AI agents", "LLMs, SLMs and RAG", "FastAPI services"],
  },
  {
    id: "hamza-adeel",
    name: "Hamza Adeel",
    role: "Co-Founder & CEO",
    linkedin: "https://www.linkedin.com/in/hamzaadeeldev/",
    initials: "HA",
    summary: "Full-stack software engineering, and AI built into applications people use.",
    biography: [
      "Hamza Adeel started ONEXA together with Ali Hassan and leads the company as Co-Founder & CEO. The focus is full-stack software engineering: the interface, the API behind it and the data beneath, designed as one application.",
      "With a background in computer science studies, Hamza Adeel also builds AI into that software, so that a model does one defined job inside an application. Published code includes the report software for Alaya Eye Care, FinWise AI, MediGuide AI and several full-stack web applications.",
    ],
    focus: ["Full-stack development", "Software engineering", "AI integration", "Web applications", "Interface and API design"],
  },
];
