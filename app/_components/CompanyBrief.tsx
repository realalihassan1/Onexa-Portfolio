import { company, founders } from "../company";
import { edge, heading } from "./pages/parts";

const link = "text-[var(--pure-white)] underline decoration-white/30 underline-offset-[5px] transition-colors hover:decoration-[var(--cyan-blue)]";
const answer = "max-w-[62ch] text-pretty leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8";

/** The company in plain words, between the projects and the invitation to write. Rendered on the server, without any animation. */
export default function CompanyBrief() {
  const [first, second] = founders;
  const facts = [
    ["Who founded ONEXA?", <>ONEXA started in {company.founded}. It is founded and led by its founding partners, <a href={`/founders#${first.id}`} className={link}>{first.name}</a>, {first.role}, and <a href={`/founders#${second.id}`} className={link}>{second.name}</a>, {second.role}.</>],
    ["What is Forward Deployed AI Engineering?", <>Engineers start inside your process instead of waiting for a specification. They follow real work, build beside the people who do it, and adjust the software to what they find. <a href="/services/forward-deployed-ai-engineering" className={link}>How it works</a></>],
    ["Which problems do we solve?", <>Work that people repeat by hand: copying paper forms, rebuilding the same report, researching companies one by one, moving details between tools. <a href="/services" className={link}>All services</a></>],
    ["What have we built?", <>Software that reads survey forms for <a href="/projects/momentum-international" className={link}>Momentum International</a>, a CRM for <a href="/projects/cuibex-crm" className={link}>CUIBEX</a>, and examination reports for <a href="/projects/alaya-eye-care" className={link}>Alaya Eye Care</a>. We also build <a href="/projects" className={link}>projects of our own</a>.</>],
    ["What is OPI?", <>ONEXA Personalized Intelligence is the reasoning framework behind our solutions. It can also be integrated into a client’s own workflow. <a href="/projects/opi" className={link}>Read about OPI</a></>],
    ["How do you work with us?", <>Write to <a href={`mailto:${company.email}`} className={link}>{company.email}</a> and describe one task that takes too long. We begin with that task.</>],
  ] as const;
  return (
    <section id="company" aria-labelledby="company-title" className={`relative bg-[var(--midnight-black)] py-20 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-36 ${edge}`}>
      <div className="lg:sticky lg:top-32 lg:self-start">
        <h2 id="company-title" className={`${heading} !text-[clamp(1.75rem,3.1vw,3.2rem)] max-w-[20ch]`}>{company.positioning}</h2>
        <p className="mt-6 max-w-[46ch] text-pretty leading-7 text-[#b7c1d2] lg:mt-8 lg:text-lg lg:leading-8">{company.location}</p>
      </div>
      <div className="mt-12 border-t border-white/12 lg:mt-0">
        {facts.map(([question, text]) => (
          <div key={question} className="border-b border-white/12 py-6 lg:py-7">
            <h3 className="text-lg font-medium tracking-[-.015em] text-[var(--pure-white)] lg:text-xl">{question}</h3>
            <p className={`mt-2 ${answer}`}>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
