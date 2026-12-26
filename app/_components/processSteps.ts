export type ProcessStep = { number: string; phase: string; title: string; description: string; support: string };

export const processSteps: ProcessStep[] = [
  {
    number: "01",
    phase: "Discover",
    title: "Understanding Before Building.",
    description: "We explore your business, understand your challenges, and identify opportunities where technology can create meaningful impact.",
    support: "Business / Challenges / Opportunity",
  },
  {
    number: "02",
    phase: "Strategize",
    title: "Turning Ideas Into Direction.",
    description: "We define the right strategy, architecture, technologies, and implementation roadmap for your project.",
    support: "Strategy / Architecture / Roadmap",
  },
  {
    number: "03",
    phase: "Design",
    title: "Giving Ideas Their Identity.",
    description: "We create thoughtful interfaces, intuitive experiences, and structured product designs aligned with your vision.",
    support: "Interface / Experience / Identity",
  },
  {
    number: "04",
    phase: "Develop",
    title: "Engineering What Matters.",
    description: "We build reliable, scalable, and intelligent digital solutions using carefully selected technologies.",
    support: "Engineering / Integration / Quality",
  },
  {
    number: "05",
    phase: "Deploy & Evolve",
    title: "Built to Perform. Ready to Grow.",
    description: "We launch, test, optimize, and continuously improve solutions to support your evolving business needs.",
    support: "Launch / Optimization / Growth",
  },
];
