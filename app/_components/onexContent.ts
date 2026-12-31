/** Copy for About Us and Technology. Wording comes from the previous sections; see each note for its source. */

import { company } from "../company";

export const about = {
  title: ["One Vision.", "Multiple Possibilities."],
  introduction: company.positioning,
  approach: company.location,
};

export const philosophy = {
  title: "Our Core Philosophy",
  introduction: "Three principles that shape every decision, every project, and every experience we create.",
  principles: [
    { number: "01", title: "Think Beyond.", description: "We look beyond conventional solutions to discover better possibilities." },
    { number: "02", title: "Build With Purpose.", description: "Every design, line of code, and intelligent system has a reason to exist." },
    { number: "03", title: "Move Forward.", description: "We embrace emerging technologies to create solutions ready for tomorrow." },
  ],
};

export const opi = {
  name: "OPI",
  fullName: "ONEXA Personalized Intelligence",
  description: "The intelligence and reasoning behind ONEXA solutions: a framework that supports business logic and decisions, and can be integrated into a client’s own workflow.",
};

/** The company vision, told one sentence at a time while the orb becomes the architecture. */
export const vision = [
  "We believe technology should do more than solve problems.",
  "It should create opportunities, simplify complexity and help businesses move forward.",
  "We bring ideas, engineering and intelligence together to make that happen.",
];

export const technology = {
  title: ["Built with technology.", "Tuned for experience."],
  introduction: "The tools behind this website and the projects we have built.",
  /** Only tools found in package.json or listed under a project in SelectedWork.tsx. */
  categories: [
    { number: "01", title: "3D & Rendering", description: "3D scenes, materials and visual effects rendered directly in the browser.", tools: ["Three.js", "React Three Fiber", "Drei", "WebGL"] },
    { number: "02", title: "Motion & Scroll", description: "Scroll-linked motion and interface transitions, with reduced-motion support.", tools: ["Framer Motion", "GSAP", "ScrollTrigger", "Lenis"] },
    { number: "03", title: "Web Experience", description: "Responsive interface components and layouts designed for different screens.", tools: ["Next.js", "React", "TypeScript", "Tailwind CSS"] },
    { number: "04", title: "AI & Backend", description: "The language models, retrieval and server-side tools used in our projects.", tools: ["Python", "FastAPI", "LangChain", "OpenAI API", "Gemini AI", "FAISS", "Streamlit", "SQLite"] },
    { number: "05", title: "Delivery", description: "Builds and edge delivery that keep this website widely available.", tools: ["Cloudflare Workers", "Vite"] },
  ],
  statement: ["The technology is the foundation.", "Intelligence is the difference."],
};
