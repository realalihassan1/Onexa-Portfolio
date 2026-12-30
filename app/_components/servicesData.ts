export type Service = {
  number: string;
  title: string;
  /** Short name for the navigation indicator. */
  label: string;
  summary: string;
  detail: string;
  capabilities: string[];
  deliverables: string[];
  accent: string;
  /** The page that says more about it. */
  page: string;
};

export const services: Service[] = [
  {
    number: "01",
    title: "AI Automation & Workflows",
    label: "Automation",
    summary: "Intelligent automation systems that simplify operations, connect tools and eliminate repetitive processes.",
    detail: "We map how work moves through your business, then build automations that carry it from one tool to the next, with AI handling the reading, sorting and drafting along the way.",
    capabilities: ["Workflow automation", "AI-assisted processing", "Tool and API integration", "Repetitive task removal"],
    deliverables: ["Process map", "Working automations", "Handover documentation"],
    accent: "#00A8FF",
    page: "/services/ai-automation",
  },
  {
    number: "02",
    title: "Custom Software Development",
    label: "Software",
    summary: "Purpose-built software applications and digital systems designed around specific business requirements.",
    detail: "Software shaped around your requirements rather than the other way round. We design the structure first, then engineer each part so it is reliable today and straightforward to extend later.",
    capabilities: ["Application development", "System architecture", "API development", "Database design"],
    deliverables: ["Technical plan", "Tested application", "Source code and documentation"],
    accent: "#FFB45C",
    page: "/services/custom-software-development",
  },
  {
    number: "03",
    title: "Web & Digital Experiences",
    label: "Experiences",
    summary: "Modern websites, interactive platforms and high-performance digital experiences.",
    detail: "Websites and interactive platforms where design, motion and speed work together. Every page is built to respond well on any screen and to stay clear and accessible.",
    capabilities: ["Website design and build", "Interactive platforms", "3D and motion design", "Responsive, accessible interfaces"],
    deliverables: ["Interface design", "Production website", "Launch support"],
    accent: "#A79BFF",
    page: "/services",
  },
  {
    number: "04",
    title: "Business Solutions & Systems",
    label: "Systems",
    summary: "Technology-driven systems that improve business operations, processes and organizational efficiency.",
    detail: "We bring separate processes, data and tools into one organized system, so teams share the same information and everyday operations take fewer steps.",
    capabilities: ["Operations systems", "Process improvement", "Internal tools and dashboards", "System integration"],
    deliverables: ["Requirements review", "Configured business system", "Team onboarding guide"],
    accent: "#1677FF",
    page: "/services/business-process-automation",
  },
  {
    number: "05",
    title: "Intelligent Lead Generation",
    label: "Leads",
    summary: "Intelligent prospect research, automated outreach and CRM-connected lead generation workflows.",
    detail: "A connected path from finding a prospect to following up: research gathers and qualifies businesses, outreach is drafted for each one, and every step is recorded in your CRM.",
    capabilities: ["Prospect research", "Lead qualification", "Automated outreach", "CRM integration"],
    deliverables: ["Lead generation workflow", "Outreach templates", "CRM connection"],
    accent: "#4FE3D0",
    page: "/services/crm-development",
  },
];
