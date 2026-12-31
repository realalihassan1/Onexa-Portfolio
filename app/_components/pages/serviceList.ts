/** The services with a page of their own, in the order they are listed. Safe to import anywhere: it holds only names. */
export const serviceList = [
  { slug: "forward-deployed-ai-engineering", name: "Forward Deployed AI Engineering", line: "Engineers who start inside your process and build there." },
  { slug: "ai-orchestration", name: "AI Orchestration", line: "Models, code, data and people, each doing the step they are good at." },
  { slug: "ai-automation", name: "AI Automation", line: "AI that reads, sorts and drafts, with a person checking what matters." },
  { slug: "ai-agents", name: "AI Agents", line: "Software that works toward a goal, inside limits you set." },
  { slug: "business-process-automation", name: "Business Process Automation", line: "A paper or manual process, redesigned from first step to last." },
  { slug: "workflow-automation", name: "Workflow Automation", line: "Separate steps and tools that pass work along by themselves." },
  { slug: "custom-software-development", name: "Custom Software Development", line: "Applications built around one organization’s way of working." },
  { slug: "crm-development", name: "CRM Development", line: "A CRM shaped by how you find, judge and contact customers." },
  { slug: "ai-integration", name: "AI Integration", line: "Language models added to software, with checks around every answer." },
  { slug: "business-intelligence", name: "Business Intelligence", line: "Scattered information gathered, sorted and ready for a decision." },
];

export const serviceBySlug = (slug: string) => serviceList.find((service) => service.slug === slug)!;
