import type { Shot } from "./parts";

/** One worked example per service, each in the form that suits it. */
export type Example =
  | { kind: "roles"; name: string; intro: string; columns: [string, string[]][] }
  | { kind: "compare"; name: string; intro: string; heads: [string, string]; rows: [string, string][] }
  | { kind: "chain"; name: string; intro: string; steps: [string, string][] }
  | { kind: "questions"; name: string; intro: string; items: [string, string][] }
  | { kind: "record"; name: string; intro: string; title: string; rows: [string, string, string][] };

export type ServicePage = {
  title: string;
  description: string;
  /** The first sentence under the name, and the paragraph that explains the service. */
  lede: string;
  about: string[];
  problems: { name: string; items: string[] };
  example: Example;
  delivers: [string, string][];
  approach: [string, string][];
  uses: { name: string; items: [string, string][] };
  /** The project that shows it best, with a picture, and others that also do. */
  proof: { slug: string; line: string; shot: Shot };
  more: [slug: string, line: string][];
  /** Where a neighbouring service is the better fit. */
  instead: { slug: string; text: string };
  contact: { name: string; text: string };
};

const shot = (file: string, size: [number, number], alt: string): Shot => ({ src: `/projects/${file}.webp`, size, alt });

export const servicePages: Record<string, ServicePage> = {
  "forward-deployed-ai-engineering": {
    title: "Forward Deployed AI Engineering Services",
    description: "What forward deployed AI engineering means and how ONEXA does it: engineers start inside your process, build around real cases and adjust to what they find.",
    lede: "The engineers who build your software start where the work happens, not where the specification ends.",
    about: ["Forward Deployed AI Engineering means that the people who write the code work directly on the client’s process. They follow a real case, build a first version around it, and change it with the people who use it.", "It suits AI because nobody can specify in advance how a model will handle your handwriting, your customers or your documents. You find out by trying it on real material, close to those who can tell a good answer from a bad one."],
    problems: { name: "When this way of working helps", items: ["The process lives in people’s heads, not in a document", "An AI demo worked, but not on your own material", "Earlier software matched the specification and missed the work", "Nobody knows yet which step AI should take over"] },
    example: { kind: "compare", name: "Two ways to build the same system", intro: "The differences show early, usually with the first document that does not follow the rules.", heads: ["From a specification", "Forward deployed"], rows: [["Begins with a list of features", "Begins with one real case, followed from start to end"], ["Uses tidy sample data", "Uses your difficult documents, with private details removed"], ["Treats exceptions as change requests", "Expects exceptions, and decides with you who handles them"], ["Ends when the features are delivered", "Ends when your team can do the task with it"]] },
    delivers: [["A map of the real process", "Including the exceptions that nobody wrote down."], ["A first version around one case", "Small enough to judge, real enough to use."], ["The finished system", "Extended step by step from what the first version showed."], ["A handover", "Code, documentation and an introduction for your team."]],
    approach: [["Follow the work", "We go through a case with the person who handles it, and note where it waits."], ["Divide the steps", "Each step goes to a model, to code or to a person. We write down why."], ["Try it on real material", "The first test is a bad scan or a messy email, not a perfect one."], ["Stay close to the output", "If your team relies on a particular sheet or form, the software produces that."]],
    uses: { name: "Where we have worked this way", items: [["Paper surveys", "Momentum’s own form and Excel layout set the design."], ["Clinical reports", "Alaya’s form follows the order of an eye examination."], ["Business development", "CUIBEX’s own criteria decide which businesses qualify."], ["Our own outreach", "We built Insight around the way we look for clients."]] },
    proof: { slug: "momentum-international", line: "Built around the company’s existing paper form and the spreadsheet it always ended in.", shot: shot("momentum/pages", [1728, 1080], "Momentum International’s upload screen with the front and back of a sample survey form") },
    more: [["alaya-eye-care", "One clinic’s report, turned into the form that writes it."], ["cuibex-crm", "The client’s idea of a good prospect, made into rules."]],
    instead: { slug: "custom-software-development", text: "Is the process clear, and only the software missing?" },
    contact: { name: "Show us one real case.", text: "Choose something your team handled this week and tell us what happened, step by step. Please leave out names and private details." },
  },

  "ai-orchestration": {
    title: "AI Orchestration Services for Business Systems",
    description: "AI orchestration coordinates language models, code, data and people in one process. See how ONEXA builds it, with a seven-step example from a real CRM.",
    lede: "One model call is easy. Orchestration is everything that has to happen before and after it.",
    about: ["AI orchestration means coordinating models, ordinary code, data sources and people so that together they finish a task. It decides what runs first, what each step receives, what is checked, and who has the last word.", "Without it, a model is a clever text box. With it, the answer from one step becomes safe input for the next."],
    problems: { name: "Signs you need it", items: ["People copy answers from a chat window into other software", "One long instruction tries to do five jobs", "A wrong answer early on spoils everything after it", "When the model is slow or unavailable, the work simply stops"] },
    example: { kind: "chain", name: "Around one judgment, six other steps", intro: "How CUIBEX CRM decides whether to write to a business. The model is used twice. Code and people do the rest.", steps: [["Read", "Code fetches up to six public pages of a website."], ["Judge", "The model says if the business is relevant, with quotes."], ["Verify", "Code looks up every quote on the site and drops invented ones."], ["Match", "The suggested service must exist in the client’s catalogue."], ["Draft", "The model writes one email from that record."], ["Approve", "A person edits, approves or removes the email."], ["Send", "A queue sends at a set pace, within daily limits."]] },
    delivers: [["A map of the steps", "What each one receives, returns and may decide."], ["The running system", "Models, code and data sources connected in one process."], ["Checks between steps", "So that one bad answer does not travel onward."], ["Behavior on failure", "Retries, pauses and clear messages, agreed in advance."]],
    approach: [["Small steps, fixed shapes", "Every model answer has a defined structure, so that code can read and test it."], ["Rules in code", "What must never happen is enforced by code. An instruction to a model is only a request."], ["Plan for a busy model", "Momentum’s software tries up to three times, with growing pauses in between."], ["Technology", "Python and FastAPI, Google Gemini and OpenAI models, and retrieval where answers need your documents."]],
    uses: { name: "Processes worth orchestrating", items: [["Documents to records", "Read, check, correct, store and export."], ["Research to outreach", "Find, read, judge, draft, approve and send."], ["Question to answer", "Search your documents, then answer from what was found."], ["Figures to explanation", "Code calculates, and a model puts the result into words."]] },
    proof: { slug: "cuibex-crm", line: "Every reason the model gives is checked against the website before anyone relies on it.", shot: shot("cuibex/evidence", [1500, 815], "CUIBEX website analysis of an invented company, with two quotes checked against its website") },
    more: [["insight-crm", "Seven steps from search to sent email, with one approval."], ["momentum-international", "A model reads, code checks, an employee saves."], ["finwise-ai", "Exact figures first, then the explanation."], ["opi", "The reasoning framework behind this way of building."]],
    instead: { slug: "ai-integration", text: "Do you need one model in software you already have?" },
    contact: { name: "What happens after the AI answers?", text: "Describe a task with several steps and tell us where a wrong answer would hurt. That is where we start drawing." },
  },

  "ai-agents": {
    title: "AI Agents and Intelligent Business Systems",
    description: "What an AI agent is, where it helps a business and where it should stop. ONEXA builds agents that work inside set limits and ask a person before acting.",
    lede: "An agent chooses its own next step. The engineering lies in deciding which steps it may choose.",
    about: ["An AI agent is software that works toward a goal: it takes in a situation, decides what to do next, and uses the tools it has been given. That is different from a fixed workflow, which always takes the same route.", "Freedom is useful when every case is different. It is a risk when an action cannot be taken back. We give a system as much freedom as the task needs, and no more. Often a fixed workflow with one intelligent step is the better choice, and we will tell you so."],
    problems: { name: "Where an agent can help", items: ["Every request needs a different combination of steps", "People ask in their own words, by voice or in writing", "The answer is spread over several sources", "Research goes on until enough is known, not for a set number of steps"] },
    example: { kind: "roles", name: "What it may do alone", intro: "The limits below come from our own projects: the two CRMs, Momentum’s software and the ONEXA Visionary assistant.", columns: [["Alone", ["Read public pages and collect facts", "Hold a spoken conversation", "Prepare a draft"]], ["After approval", ["Send an email", "Save a record read from a form", "Start a campaign"]], ["Never", ["Write to someone on the do-not-email list", "Use a quote that is not on the website", "Fill in an answer it could not read"]]] },
    delivers: [["A list of permissions", "What the agent may do alone, may only propose, and may never do."], ["The working agent", "Connected to the tools and data its task needs."], ["A place for approvals", "Where people see what is proposed, and why."], ["A record of its work", "What was found, decided and changed by a person."]],
    approach: [["Goal before tools", "We define when the task is finished, then add only the tools it takes."], ["Limits in code", "Permissions and daily limits are enforced outside the model."], ["Text is data", "What an agent reads on a page or a form is never treated as an instruction."], ["Technology", "Python and FastAPI, Google Gemini including live voice, OpenAI models, and retrieval."]],
    uses: { name: "Agents with a clear job", items: [["Research", "Reads up on a business and reports with its sources."], ["Knowledge", "Answers questions from your organization’s own documents."], ["Voice", "Takes spoken commands on a desktop."], ["Preparation", "Collects what a person needs before deciding."]] },
    proof: { slug: "onexa-visionary", line: "A desktop assistant that listens, answers aloud and takes files and commands.", shot: shot("visionary/interface", [1048, 655], "ONEXA Visionary: system readings on the left, and the face model listening") },
    more: [["insight-crm", "Researches businesses and proposes outreach."], ["cuibex-crm", "Judges with evidence, then waits for a person."], ["opi", "Reasoning over an organization’s own knowledge."]],
    instead: { slug: "workflow-automation", text: "Are the steps always the same?" },
    contact: { name: "What would you let it do alone?", text: "Tell us the goal, and the one action it must never take without asking. Those two answers shape the whole system." },
  },

  "ai-automation": {
    title: "AI Automation: Intelligent Business Automation",
    description: "ONEXA builds AI automation that reads documents, sorts information and drafts text, with a person approving what matters. See how it works in real projects.",
    lede: "Software that can read, sort and write a first draft, so people spend their time deciding.",
    about: ["Ordinary automation needs tidy input: a number in a field, a file in a folder. Much of everyday work is not like that. It arrives as handwriting, as a website, or as an email in someone’s own words.", "Language models can handle that kind of input. Intelligent automation puts them at the right step of a task, and surrounds them with rules and human approval."],
    problems: { name: "Signs it could help", items: ["People read documents only to type them in again", "Incoming messages wait until somebody sorts them", "The same kind of text is written from scratch every day", "Research is skipped because it takes too long"] },
    example: { kind: "roles", name: "Who does what", intro: "This is how the work is divided in the software we built for Momentum International, which turns survey forms into records.", columns: [["AI", ["Reads the handwriting on a photo", "Finds the answer to each heading", "Leaves a blank where it cannot read"]], ["Code", ["Keeps front and back pages together", "Puts each value in its field", "Exports saved records to Excel"]], ["People", ["Check the extracted values", "Fill in the blanks", "Decide what is saved"]]] },
    delivers: [["A map of the task", "Every step, marked as work for AI, for code, or for a person."], ["The working automation", "Connected to the files and tools it needs."], ["A review screen", "Where people check and correct what the AI produced."], ["Clear behavior when unsure", "What happens when the model cannot read or support something."]],
    approach: [["Choosing the step", "We look for the one step where reading or writing holds everything up, and start there."], ["Choosing the model", "Google Gemini and OpenAI models are the ones we have used. The task decides which."], ["Testing on your material", "Your own difficult examples, such as bad scans and messy emails, are the real test."]],
    uses: { name: "Where it fits", items: [["Forms and paperwork", "Photos and PDFs become structured records."], ["Customer messages", "Inquiries are sorted and a reply is drafted for approval."], ["Research", "Websites are read and summarized with their sources."], ["Reports", "Finished figures are explained in plain language."]] },
    proof: { slug: "momentum-international", line: "Handwritten survey forms, read by Gemini, checked by employees and exported to Excel.", shot: shot("momentum/review", [1728, 1080], "Momentum International’s review screen with sample values read from a form") },
    more: [["insight-crm", "Reads websites and drafts one email per business."], ["cuibex-crm", "Judges relevance, and has to quote its evidence."]],
    instead: { slug: "ai-integration", text: "Already have software and want to add a model to it?" },
    contact: { name: "Which task do you repeat every day?", text: "Tell us what comes in, what goes out, and what happens between. We will tell you honestly if AI is needed for it." },
  },

  "business-process-automation": {
    title: "Business Process Automation Services",
    description: "ONEXA redesigns paper and manual processes as software, from the first form to the final report. See two real examples built for a clinic and a survey company.",
    lede: "We take a whole process, from the first form to the final report, and rebuild it as software.",
    about: ["Automating one step rarely fixes a slow process. The delay moves to the next step. Business process automation looks at the full path of the work, who touches it, and where it waits.", "Then the path itself is redesigned. Some steps disappear, some become automatic, and a few stay with people on purpose."],
    problems: { name: "Signs a process is ready", items: ["The same details are written down more than once", "Nobody can say where a case stands without asking", "Reports are assembled by hand at the end of each month", "Everything depends on one person who knows how it works"] },
    example: { kind: "compare", name: "One process, before and after", intro: "The eye examination report at Alaya Eye Care in Multan, before and after we built software for it.", heads: ["Before", "After"], rows: [["The report is prepared by hand", "One form follows the examination"], ["Headings and tables are laid out again", "The layout is always the same"], ["Findings are arranged for each document", "Left and right eye sit side by side"], ["Every patient’s document is formatted separately", "A Word file and an A4 print come from one entry"]] },
    delivers: [["A process map", "How the work runs today, including the unofficial parts."], ["A redesigned process", "Agreed with the people who do the work, before anything is built."], ["The software", "Forms, records, approvals and documents in one place."], ["A handover", "Documentation and an introduction for the team."]],
    approach: [["Sit with the work", "We ask to see a real case from beginning to end, with private details removed."], ["Remove before automating", "A step that nobody needs should not be made faster."], ["Keep the output familiar", "If your team relies on an Excel sheet or a printed form, the software produces exactly that."]],
    uses: { name: "Processes that suit it", items: [["Clinical and service reports", "Record findings once, and get a finished document."], ["Surveys and inspections", "From paper in the field to one searchable set of records."], ["Applications and onboarding", "Collect, check, approve and file without copying."], ["Internal requests", "One place to ask, with a visible status."]] },
    proof: { slug: "alaya-eye-care", line: "An eye clinic’s examination form that produces its Word and print reports.", shot: shot("alaya/interface", [1920, 1200], "The empty examination report form built for Alaya Eye Care") },
    more: [["momentum-international", "Paper survey forms, digitized, reviewed and exported to Excel."]],
    instead: { slug: "workflow-automation", text: "Is the process fine, and only the handovers are slow?" },
    contact: { name: "Walk us through one case.", text: "Pick one process and describe the last time it ran, step by step. That tells us more than an organization chart." },
  },

  "workflow-automation": {
    title: "Workflow Automation Solutions",
    description: "ONEXA connects separate steps and tools so work moves along by itself, with queues, limits and human approval where they belong. See a real seven-step workflow.",
    lede: "Work should move to the next step by itself. We build the connections that make it do so.",
    about: ["In many teams the tools are fine. The trouble lies between them, where a person exports a list, renames a file, pastes it elsewhere and tells a colleague it is ready.", "Workflow automation takes over those handovers. Each step starts when the one before it is done, and stops when something needs a person."],
    problems: { name: "Signs of a broken handover", items: ["Copying from one system into another is somebody’s job", "Work waits because nobody knew it was ready", "The same list exists in several versions", "Steps are forgotten on busy days"] },
    example: { kind: "chain", name: "Seven steps, one approval", intro: "The outreach workflow in Insight, our own CRM. Six steps run on their own. One waits for a person.", steps: [["Discover", "A search finds businesses in several directories."], ["Clean", "Duplicates are merged into one record."], ["Read", "Up to six pages of each website are read."], ["Research", "Findings are marked stated, possible or unknown."], ["Draft", "Each email is written from its own record."], ["Approve", "A person edits, approves or discards the draft."], ["Send", "A queue sends one at a time, within daily limits."]] },
    delivers: [["A workflow diagram", "Each step, what starts it, and what can stop it."], ["Working connections", "Between your tools, through their APIs where they have one."], ["Queues and limits", "So a fast system does not overwhelm a slow one, or a customer."], ["Visible status", "What is running, waiting or stuck."]],
    approach: [["Triggers and conditions", "We define what starts each step and what must be true before it does."], ["Failure as a normal case", "Every connection fails at some point. The workflow should pause and say so, not lose work."], ["Built in code", "We build with Python and FastAPI, so a workflow can grow without hitting the limits of a drag-and-drop tool."]],
    uses: { name: "Workflows worth connecting", items: [["Lead to follow-up", "Find, check, write, approve, send."], ["Document to record", "Upload, read, review, export."], ["Form to notification", "An entry reaches the right person at once."], ["Data between systems", "One change, carried to every place that needs it."]] },
    proof: { slug: "insight-crm", line: "Discovery, research, drafting and a paced sending queue in one workflow.", shot: shot("insight/queue", [1600, 1000], "Insight’s campaign queue with a running sample campaign and buttons to pause or cancel it") },
    more: [["cuibex-crm", "Four ways to find a business, leading to one careful way out."], ["momentum-international", "From an uploaded photo to an exported spreadsheet."]],
    instead: { slug: "business-process-automation", text: "Does the process itself need rethinking first?" },
    contact: { name: "Where does work get stuck?", text: "Name two tools you copy between and what you copy. That is usually the best place to begin." },
  },

  "custom-software-development": {
    title: "Custom Software Engineering and Development",
    description: "Custom software engineering by ONEXA: web and desktop applications built around the way you work, with architecture, interface, API, data and documentation.",
    lede: "Applications built around the way you work, when ready-made software makes you work its way.",
    about: ["Ready-made software is often the right choice. It is cheaper to start with and somebody else maintains it. Custom software earns its place when the way you work is what sets you apart, or when no product fits without a workaround.", "Custom software engineering covers the structure, the interface, the server and the data as one design. We build web and desktop applications, from the first sketch of the structure to the version your team uses every day."],
    problems: { name: "When custom makes sense", items: ["Your team works around its software every day", "You pay for a large product and use a small corner of it", "A spreadsheet has quietly become a critical system", "Your documents or data have a format no product supports"] },
    example: { kind: "questions", name: "Four questions before we write code", intro: "We ask these at the start. Sometimes the answers point to an existing product, and we say so.", items: [["Who will use it, and where?", "At a desk, on a phone, or at a computer without a mouse. For Alaya’s form, the Tab key mattered."], ["What must it produce?", "Working back from the final document or export shows what has to be recorded. Momentum needed its own Excel layout."], ["What may go wrong?", "Lost connection, unreadable input, a wrong click. Momentum’s software can restore deleted records."], ["Who looks after it later?", "The choice of technology should suit the people who will maintain it."]] },
    delivers: [["A technical plan", "Structure, technologies and the order of work."], ["A tested application", "Interface, server and data working together."], ["Source code and documentation", "So another developer could continue the work."], ["A path to extend it", "Parts that can be added without starting again."]],
    approach: [["Web applications", "Next.js, React and TypeScript for the interface."], ["Services and APIs", "Python with FastAPI for logic, data and connections to other systems."], ["Desktop applications", "Python with PyQt6 when software has to live on the computer."], ["Documents", "Word and Excel files produced directly by the application."]],
    uses: { name: "What we have built", items: [["Record-keeping systems", "Entry, review, search and export around one kind of record."], ["Document generators", "Fill in a form and receive a finished document."], ["Internal tools", "Small applications that replace one important spreadsheet."], ["Desktop assistants", "Voice, files and commands in one window."]] },
    proof: { slug: "alaya-eye-care", line: "A form, a Word generator and a print layout, built for one clinic.", shot: shot("alaya/examination", [1904, 1190], "The eye examination table in the software built for Alaya Eye Care, with nine examinations and a column for each eye") },
    more: [["momentum-international", "Upload, review, records and Excel export in one application."], ["onexa-visionary", "A desktop assistant with live voice."], ["face-recognition", "Attendance through a camera."]],
    instead: { slug: "crm-development", text: "Is it mainly about customers and sales?" },
    contact: { name: "What does your software get wrong?", text: "Tell us about the workaround your team uses most. It usually describes the feature you need." },
  },

  "crm-development": {
    title: "Custom CRM Development Services",
    description: "ONEXA develops custom CRM systems that find, research and qualify leads and prepare outreach. See the CRM we built for CUIBEX and our own, Insight.",
    lede: "A CRM built around how you find customers, judge them and write to them.",
    about: ["A standard CRM is a good filing cabinet. It stores what people type in, so it is only as useful as their patience for typing.", "We build CRMs that do part of the work themselves. They find businesses, read their websites, sort them by your own rules and prepare the first message. The record fills up as the work is done."],
    problems: { name: "Signs you have outgrown yours", items: ["Leads are found in one tool and tracked in another", "Records are half empty because nobody has time to fill them", "You cannot say why a lead was marked as good", "Follow-up depends on memory"] },
    example: { kind: "record", name: "What one record can hold", intro: "A sample record, in the way our own CRM keeps it. Every line says where it came from, so nobody mistakes a guess for a fact.", title: "Sample Dental Studio", rows: [["Business type", "Dental clinic", "From the directory"], ["Website", "sample-dental.example", "From the directory"], ["Services", "Check-ups, hygiene visits, orthodontics", "Stated on its website"], ["Appointments", "Requested by phone or email", "Stated on its website"], ["Possible need", "Handling appointment requests", "Possible, not confirmed"], ["Systems in use", "Unknown", "Not on its website"]] },
    delivers: [["Lead discovery", "Search by trade and place, or collect websites from directories."], ["Research and qualification", "Your criteria, applied the same way every time, with reasons."], ["Outreach with approval", "Drafts per customer, a sending queue, daily limits and a do-not-email list."], ["Overview and export", "Where every lead stands, and your data in Excel when you want it."]],
    approach: [["Your criteria first", "We write down what makes a good customer for you, before any screen is designed."], ["Evidence beside every judgment", "In CUIBEX, a quote that is not on the website word for word is dropped."], ["Technology", "FastAPI and Next.js, with a language model for reading and drafting."]],
    uses: { name: "Who it suits", items: [["Companies selling to other businesses", "Many small prospects, each needing a little research."], ["Agencies and studios", "Outreach that has to be specific to be read."], ["Local service providers", "Searching by trade, county or city."], ["Teams leaving a spreadsheet", "One shared record in place of several copies."]] },
    proof: { slug: "cuibex-crm", line: "Search, website research, qualification and approved outreach for CUIBEX.", shot: shot("cuibex/interface", [1600, 1000], "CUIBEX CRM with invented companies: lead search, result counts and a map") },
    more: [["insight-crm", "Our own CRM, which separates facts from possibilities."]],
    instead: { slug: "business-intelligence", text: "Do you need answers from your data more than outreach?" },
    contact: { name: "How do you decide who to call?", text: "Tell us what you check before contacting someone new. Those checks become the heart of the system." },
  },

  "ai-integration": {
    title: "AI Integration Services: LLMs in Your Software",
    description: "ONEXA integrates language models from Google and OpenAI into software, with rules, checks and fallbacks around every answer. See four safeguards we use.",
    lede: "Connecting a language model is quick. Making its answers safe to rely on is the real work.",
    about: ["AI integration means connecting a model to software you already have or are about to build. It can answer questions, read files, explain results or hold a conversation.", "The connection itself is short. Most of our effort goes into what surrounds it: which facts the model receives, what form its answer must take, and what happens when the answer is not good enough."],
    problems: { name: "What usually goes wrong", items: ["The demo impressed everyone, and the real answers do not", "The model invents details that sound right", "Answers change shape, and the software cannot read them", "Nobody decided what happens when the model fails"] },
    example: { kind: "questions", name: "Four safeguards from our own projects", intro: "Each of these runs in software we have built.", items: [["Check the shape", "MediGuide AI accepts an answer only in six named parts. An answer it cannot read shows an error, never a guess."], ["Check the evidence", "CUIBEX compares every quote with the website, word for word, and drops it if it is not there."], ["Keep arithmetic in code", "FinWise AI gives the model finished totals and ratios. It explains them and calculates nothing."], ["Allow a blank", "Momentum’s software tells the model not to guess. What it cannot read stays empty for a person."]] },
    delivers: [["A tested connection", "To the model that suits the task, with your keys and your account."], ["Instructions and rules", "Written down, versioned and testable like the rest of the code."], ["Checks on every answer", "For form, evidence and limits, before anyone sees it."], ["A plan for failure", "What the user sees when the model is wrong, slow or unavailable."]],
    approach: [["Google Gemini", "For reading images and for live voice."], ["OpenAI models", "For structured text and explanations."], ["Retrieval (RAG)", "Finds the right passages in your own documents, so answers rest on them."], ["Computer vision", "For recognizing what a camera sees."]],
    uses: { name: "Ways to use it", items: [["Ask your documents", "Questions in plain language, answered from your own material."], ["Read an upload", "A photo or PDF becomes data in your existing system."], ["Explain a result", "Figures from your software, put into words."], ["Speak to it", "A live voice conversation inside an application."]] },
    proof: { slug: "mediguide-ai", line: "Symptom information with safety rules, six checked parts and fixed wording for urgency.", shot: shot("mediguide/summary", [1600, 1000], "MediGuide AI’s results for a sample entry, with a disclaimer and the urgency level") },
    more: [["finwise-ai", "Code calculates, the model explains."], ["onexa-visionary", "Live voice through Google Gemini."], ["opi", "Our reasoning framework, and how it reaches an organization’s own knowledge."]],
    instead: { slug: "ai-automation", text: "No software yet, just a task that takes too long?" },
    contact: { name: "What should it never say?", text: "Tell us what you want the model to do, and the answer that would cause trouble. We build from both ends." },
  },

  "business-intelligence": {
    title: "Business Intelligence and Research Systems",
    description: "ONEXA builds systems that gather scattered information, mark how certain it is, and turn it into decisions people can check. See examples from Insight and CUIBEX.",
    lede: "Information is only useful when you know how far to trust it.",
    about: ["Business intelligence is often sold as dashboards. A chart helps when the data behind it is already clean and complete. For many businesses it is neither. It sits in websites, documents, inboxes and spreadsheets.", "We start one step earlier. Our systems gather the information, record where each piece came from, and mark what is missing. Only then does it become an overview."],
    problems: { name: "Signs you need it", items: ["Two reports give two different answers", "Decisions wait while someone collects the numbers", "Nobody remembers where a figure came from", "Missing data looks the same as zero"] },
    example: { kind: "roles", name: "Three kinds of information", intro: "Insight, our own research system, labels every finding as one of these. The examples come from an invented dental clinic.", columns: [["Stated", ["“Patients request an appointment by phone or by email”", "Written on the website, with the page it came from"]], ["Possible", ["Appointment requests may take up the front desk’s time", "Suggested by a stated fact, still to be confirmed"]], ["Unknown", ["Which systems the business uses today", "Not on the website, and recorded as unknown"]]] },
    delivers: [["Connected sources", "Public websites, directories, documents and your own files."], ["Rules for sorting", "Your criteria, applied evenly, with the reason kept."], ["An overview", "Totals, status and activity on one screen."], ["Export", "Your data in Excel, for the questions we did not think of."]],
    approach: [["Start with the decision", "We ask what you would do differently if you knew the answer. That decides what to collect."], ["Keep the source", "Each finding stays linked to the place it was found."], ["Let people overrule", "A decision can be changed by hand, with a reason that is kept as well."]],
    uses: { name: "Questions it can answer", items: [["Which prospects are worth a call?", "Research and qualification over many businesses."], ["What does this market offer?", "Services and customers, collected from public websites."], ["Where do our records have gaps?", "Missing and doubtful values, made visible."], ["How did this month go?", "Exact figures, with an explanation in words."]] },
    proof: { slug: "insight-crm", line: "Eight invented businesses, researched, sorted and shown on one screen.", shot: shot("insight/overview", [1600, 1000], "Insight’s pipeline overview with sample records: totals, qualified leads and activity") },
    more: [["cuibex-crm", "Qualified, needs review or unqualified, each with evidence."], ["finwise-ai", "A month of figures, calculated and then explained."]],
    instead: { slug: "crm-development", text: "Do you want to act on it straight away, with outreach?" },
    contact: { name: "What would you like to know on Monday?", text: "Send us one question you cannot answer quickly today. We will tell you which information it would take." },
  },
};
