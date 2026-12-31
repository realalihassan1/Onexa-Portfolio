import type { FlowStep } from "../cases/types";
import { heading } from "../parts";

const kinds: Record<FlowStep[0], { label: string; look: string }> = {
  person: { label: "A person", look: "bg-[var(--metallic-silver)] text-[#101725] [--quiet:#46536a]" },
  code: { label: "Code", look: "bg-[#141d2e] text-[var(--pure-white)] [--quiet:#a9b6ca]" },
  ai: { label: "AI", look: "bg-[#0b57d0] text-white [--quiet:#dbe8ff]" },
  result: { label: "Result", look: "border border-white/45 bg-[var(--midnight-black)] text-[var(--pure-white)] [--quiet:#a9b6ca]" },
};

/** How work passes through a system, and who does each step. */
export default function Flow({ name, steps }: { name: string; steps: FlowStep[] }) {
  return (
    <section className="border-t border-white/12 py-12 lg:py-20">
      <h2 className={heading}>{name}</h2>
      <div className="relative mt-8 lg:mt-12">
        <span aria-hidden="true" className="flow-line absolute bottom-6 left-6 top-6 w-0.5 bg-[var(--electric-blue)] lg:bottom-auto lg:left-0 lg:right-0 lg:top-1/2 lg:h-0.5 lg:w-auto" />
        <ol className="flow relative grid gap-4 lg:grid-flow-col lg:auto-cols-fr">
          {steps.map(([kind, title, text]) => (
            <li key={title} className={`flex flex-col justify-between gap-6 rounded-[3px] p-5 lg:min-h-[270px] lg:p-6 ${kinds[kind].look}`}>
              <p className="text-sm text-[var(--quiet)]">{kinds[kind].label}</p>
              <div><h3 className="text-balance text-xl font-medium leading-6 tracking-[-.02em]">{title}</h3><p className="mt-2 text-pretty text-[15px] leading-6 text-[var(--quiet)]">{text}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
