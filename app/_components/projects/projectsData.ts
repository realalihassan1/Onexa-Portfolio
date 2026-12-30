/** Everything written about the nine projects. The presentation components only read from here. */

export type Classification = "Client Project" | "Example Project";

export type Project = {
  id: string;
  /** The address of its case study: /projects/<slug>. */
  slug: string;
  number: string;
  name: string;
  category: string;
  classification: Classification;
  /** One sentence, for the journey and the overview gallery. */
  introduction: string;
  description: string;
  problem: string;
  solution: string;
  capabilities: string[];
  technologies: string[];
  links: { label: string; href: string }[];
  /** Shown under the capabilities. */
  note?: string;
  /** Tints this project's light and small details. */
  accent: string;
  /** Names of its media slots. The files are listed in projectMedia.ts. */
  media: { main: string; details: [string, string] };
};

const slots = (name: string): Project["media"] => ({ main: `${name}-main`, details: [`${name}-detail-1`, `${name}-detail-2`] });

export const projects: Project[] = [
  {
    id: "visionary",
    slug: "onexa-visionary",
    number: "01",
    name: "ONEXA Visionary",
    category: "Multimodal Intelligent Personal Assistant",
    classification: "Example Project",
    introduction: "A multimodal personal assistant designed to bridge the gap between conversational AI and interactive computing.",
    description: "ONEXA Visionary is a multimodal personal assistant designed to bridge the gap between conversational AI and interactive computing. It combines real-time speech processing, intelligent response generation, and contextual assistance within a unified desktop environment.",
    problem: "Conventional digital assistants offer limited contextual interaction and lack seamless integration between voice communication, intelligent assistance, and visual learning experiences.",
    solution: "Engineered an interactive desktop assistant integrating real-time voice processing, conversational intelligence, contextual memory, and visual assistance to facilitate natural human-computer interaction.",
    capabilities: ["Real-time voice processing", "Conversational intelligence", "Contextual memory", "Visual assistance", "Unified desktop environment"],
    technologies: ["Python", "PyQt6", "Google Gemini Live API", "Real-Time Voice Processing"],
    links: [],
    accent: "#d2a650",
    media: slots("visionary"),
  },
  {
    id: "alaya-eye-care",
    slug: "alaya-eye-care",
    number: "02",
    name: "Alaya Eye Care",
    category: "Digital Clinical Documentation & Report Management System",
    classification: "Client Project",
    introduction: "A custom clinical documentation platform developed for Alaya Eye Care Multan to modernize patient reporting workflows.",
    description: "A custom clinical documentation platform developed for Alaya Eye Care Multan to modernize patient reporting workflows. The system replaces repetitive document preparation with structured data entry and automated report generation, improving documentation consistency and administrative efficiency.",
    problem: "Alaya Eye Care Multan relied on repetitive manual documentation to prepare patient examination reports. Maintaining patient records, organizing clinical findings, formatting examination tables, and generating standardized documents created unnecessary administrative overhead.",
    solution: "Developed a centralized clinical documentation system that streamlines patient information entry, examination recording, clinical notes, medication documentation, and automated report generation. Integrated downloadable Word documents and standardized print-ready layouts.",
    capabilities: ["Structured patient information entry", "Examination recording", "Clinical notes", "Medication documentation", "Automated report generation", "Downloadable Word documents", "Standardized print-ready layouts"],
    technologies: ["Next.js", "React", "JavaScript", "CSS", "DOCX Generation"],
    links: [],
    accent: "#b9d2f5",
    media: slots("alaya"),
  },
  {
    id: "cuibex-crm",
    slug: "cuibex-crm",
    number: "03",
    name: "CUIBEX CRM",
    category: "Intelligent Lead Discovery & Business Automation Platform",
    classification: "Client Project",
    introduction: "A business intelligence and customer relationship management platform developed for CUIBEX.",
    description: "A business intelligence and customer relationship management platform developed for CUIBEX. The system centralizes prospect discovery, business research, data enrichment, and intelligent lead qualification into a unified workflow, supporting more structured and efficient sales operations.",
    problem: "Business development teams face challenges in identifying qualified prospects, collecting reliable business information, researching digital presence, and managing repetitive lead-generation operations across disconnected platforms.",
    solution: "Developed an integrated CRM platform combining automated business discovery, website intelligence, data enrichment, prospect qualification, lead scoring, and automated email workflows. Implemented AI-driven business research to identify potential requirements and relevant service opportunities.",
    capabilities: ["Automated business discovery", "Website intelligence", "Data enrichment", "Prospect qualification", "Lead scoring", "Automated email workflows", "AI-driven business research"],
    technologies: ["Python", "FastAPI", "Next.js", "MongoDB", "JWT Authentication", "LLM Integration", "Web Data Extraction"],
    links: [],
    accent: "#00a8ff",
    media: slots("cuibex"),
  },
  {
    id: "face-recognition",
    slug: "face-recognition",
    number: "04",
    name: "Face Recognition",
    category: "Computer Vision-Based Identity Recognition & Attendance System",
    classification: "Example Project",
    introduction: "A computer vision application designed to streamline attendance management through automated facial identification.",
    description: "A computer vision application designed to streamline attendance management through automated facial identification. The system explores facial feature recognition and identity verification to reduce dependency on conventional manual attendance processes.",
    problem: "Traditional attendance management relies on manual verification and repetitive record maintenance, creating operational inefficiencies and opportunities for inaccurate attendance records.",
    solution: "Developed a facial recognition-based system that automates identity verification and attendance recording through computer vision techniques.",
    capabilities: ["Facial identification", "Automated identity verification", "Automated attendance recording"],
    technologies: ["Python", "Computer Vision", "Facial Recognition"],
    links: [],
    accent: "#8fb0ff",
    media: slots("face-recognition"),
  },
  {
    id: "momentum-international",
    slug: "momentum-international",
    number: "05",
    name: "Momentum International",
    category: "AI-Powered Data Digitization & Management Software",
    classification: "Client Project",
    introduction: "A custom data digitization and management solution developed for Momentum International.",
    description: "A custom data digitization and management solution developed for Momentum International. The platform transforms physical survey documentation into structured digital records through intelligent information extraction. Employees can review, validate, modify, and manage extracted information before exporting finalized datasets into Excel for reporting and further analysis.",
    problem: "Momentum International depended on physical survey forms and manual spreadsheet entry to manage collected information. Employees had to transfer paper-based records into Excel, making data organization, record modification, verification, and reporting time-consuming and inefficient.",
    solution: "Engineered an automated document-processing workflow using Google Gemini to extract structured information from uploaded images of completed survey forms. Implemented editable data tables, record management operations, verification workflows, and automated Excel report generation.",
    capabilities: ["Information extraction from survey form images", "Editable data tables", "Record management", "Verification workflows", "Automated Excel report generation"],
    technologies: ["Python", "FastAPI", "Google Gemini API", "PostgreSQL", "Excel Integration"],
    links: [{ label: "analyzedata.io", href: "https://analyzedata.io" }],
    accent: "#e6dcc4",
    media: slots("momentum"),
  },
  {
    id: "insight",
    slug: "insight-crm",
    number: "06",
    name: "Insight — ONEXA CRM",
    category: "Business Intelligence, Intelligent Prospecting & Automated Outreach Platform",
    classification: "Example Project",
    introduction: "One connected system that finds businesses, researches them, organises the prospects and automates the email outreach that follows.",
    description: "Insight is an intelligent CRM and business intelligence platform developed under ONEXA. It transforms business discovery into a structured prospecting workflow by combining business data collection, digital presence assessment, automated research, opportunity identification, and automated email outreach. The platform helps identify businesses with potential requirements for software development, workflow automation, and digital transformation, and prepares and sends approved emails to them through a paced campaign queue.",
    problem: "Businesses often lack an efficient way to discover relevant prospects, assess their digital presence, identify operational gaps, and evaluate opportunities for automation and digital transformation. Manual research, disconnected data sources, and writing and sending every email by hand make prospecting difficult to scale.",
    solution: "Developed a centralized prospect intelligence platform integrating automated business discovery, website analysis, data enrichment, AI-driven business research, lead qualification, and opportunity assessment. Implemented structured business categorization and automated analysis to identify potential automation and software requirements. Approved prospects continue into automated email outreach: drafts are written from each business's record, reviewed by a person, and sent one at a time by a campaign queue.",
    capabilities: ["Automated business discovery", "Website analysis", "Data enrichment", "AI-driven business research", "Lead qualification", "Opportunity assessment", "Structured business categorization", "AI-assisted email drafting with human review", "Automated email campaigns with a sending queue"],
    technologies: ["Python", "FastAPI", "Next.js", "MongoDB", "LLM Integration", "Business Data Extraction", "Workflow Automation"],
    links: [],
    accent: "#6f86ff",
    media: slots("insight"),
  },
  {
    id: "mediguide-ai",
    slug: "mediguide-ai",
    number: "07",
    name: "MediGuide AI",
    category: "AI-Powered Healthcare Information & Symptom Assessment Platform",
    classification: "Example Project",
    introduction: "An AI-powered healthcare information platform designed to make preliminary symptom assessment and health-related information more accessible.",
    description: "MediGuide AI is a healthcare information platform designed to make preliminary symptom assessment more accessible. Through natural-language processing and LLM integration, it interprets the symptoms a person provides and generates contextual preliminary health information in an understandable format.",
    problem: "Individuals often struggle to interpret reported symptoms and access understandable preliminary healthcare information. The lack of accessible, structured health guidance can make it difficult to understand potential health concerns.",
    solution: "Developed an interactive healthcare application that processes user-reported symptoms and generates contextual preliminary health information using language model integration.",
    capabilities: ["Processing of user-reported symptoms", "Contextual preliminary health information", "Structured guidance in six parts", "Four levels of urgency with clear wording", "Answers in ten languages", "Checks on every answer before it is shown"],
    technologies: ["Python", "Streamlit", "OpenAI API", "Natural Language Processing", "LLM Integration"],
    links: [],
    note: "Provides preliminary health information only. It is not a medical diagnosis.",
    accent: "#9fd6d8",
    media: slots("mediguide"),
  },
  {
    id: "finwise-ai",
    slug: "finwise-ai",
    number: "08",
    name: "FinWise AI",
    category: "Intelligent Financial Information & Analysis Platform",
    classification: "Example Project",
    introduction: "Turns one month of income, expenses and savings into a clear explanation.",
    description: "FinWise AI explores the integration of language models into financial information systems. A person enters one month of income, expenses and savings with a goal. Python calculates the totals and ratios, and a language model explains them as a summary, priorities and a plan for the next month.",
    problem: "Interpreting financial information and understanding financial concepts can be challenging without accessible analytical tools and structured explanations. Users need a more interactive way to engage with financial information.",
    solution: "Developed an interactive financial intelligence application integrating language model capabilities to facilitate financial information processing, contextual assistance, and accessible financial insights.",
    capabilities: ["Monthly income, expense and savings entry", "Exact totals and ratios calculated in Python", "AI-assisted financial explanations", "Priorities and a plan for the next month", "Streamed recommendations"],
    technologies: ["Python", "Streamlit", "AI/LLM API Integration"],
    links: [],
    note: "For information and education only. It is not financial advice, and it does not connect to bank accounts.",
    accent: "#63c29b",
    media: slots("finwise"),
  },
  {
    id: "opi",
    slug: "onexa-personalized-intelligence",
    number: "09",
    name: "OPI",
    category: "Enterprise Knowledge Intelligence Platform",
    classification: "Example Project",
    introduction: "A centralized intelligence layer that helps organizations make better use of the knowledge they already have.",
    description: "ONEXA Personalized Intelligence (OPI) is an enterprise-oriented intelligence solution built around large language models, Retrieval-Augmented Generation and contextual memory. It is designed to let people ask questions of their organization’s own knowledge through one conversational interface.",
    problem: "Businesses struggle to use their organizational knowledge efficiently because information is fragmented, systems are disconnected and documentation is scattered. Generic AI assistants lack business-specific context, which limits how relevant and organization-aware their answers can be.",
    solution: "A centralized intelligence layer that brings business knowledge, organizational data and AI capabilities together behind a unified conversational interface.",
    capabilities: ["Conversation with internal business knowledge", "Retrieval of relevant organizational information", "Contextual insights", "Scattered knowledge brought into one layer", "Step-by-step introduction into existing workflows"],
    technologies: ["Large Language Models (LLMs)", "Retrieval-Augmented Generation (RAG)", "Contextual Memory", "Conversational AI", "Organizational Knowledge Retrieval"],
    links: [],
    accent: "#6aa5ff",
    media: slots("opi"),
  },
];

export const universe = {
  title: ["Ideas.", "Engineered", "into Reality."],
  introduction: "A curated collection of intelligent systems, digital experiences, and software solutions developed by ONEXA.",
};
