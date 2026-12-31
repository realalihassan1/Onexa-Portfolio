import { answer, form, levels, rings } from "../../projects/mediguide/story";
import { grounds } from "../grounds";
import { onGround, Pairs, Picture, Plate, Prose, Section, type Shot } from "../parts";
import type { CaseStudy } from "./types";

const folder = "/projects/mediguide";
const on = grounds["mediguide-ai"];
const screen = (name: string, alt: string): Shot => ({ src: `${folder}/${name}.webp`, size: [1600, 1000], alt, narrow: { src: `${folder}/${name}-narrow.webp`, size: [840, 1050] } });

export const mediguide: CaseStudy = {
  title: "MediGuide AI: Symptom Information Prototype",
  description: "MediGuide AI is an educational prototype that turns reported symptoms into structured health information, with safety rules and checks on every answer.",
  lede: "An educational prototype that turns reported symptoms into careful, structured information.",
  opening: <Picture first shot={screen("start", "MediGuide AI’s opening screen with its medical disclaimer above the first questions")} className="rounded-[3px] shadow-[0_18px_44px_-18px_rgb(20_38_58/.35)]" />,
  facts: [["Made by", "ONEXA"], ["Type", "Example project"], ["Status", "Educational prototype"], ["Languages", "Ten for the answer"]],
  flow: { name: "From a symptom to careful information", steps: [
    ["person", "A concern is described", "In small, familiar pieces."],
    ["ai", "A model writes the information", "In six named parts, in the chosen language."],
    ["code", "Each part is checked", "What is missing is noted. What cannot be read shows an error."],
    ["result", "Structured information", "To read, and to take to a doctor."],
  ] },
  body: <>
    <p className="border-t border-white/12 py-6 text-pretty leading-7 text-[var(--pure-white)] lg:text-lg">MediGuide gives general information. It does not diagnose, and it does not replace a doctor. In an emergency, call your local emergency number.</p>
    <Section name="A search result is not an explanation">
      <Prose>
        <p>People who look up a symptom find pages written for everyone at once. What they rarely find is a calm summary of what they described, how soon to act, and what to ask a doctor.</p>
        <p>A language model can write that. Left alone, it can also sound far too certain. So most of the work in MediGuide went into what surrounds the model.</p>
      </Prose>
    </Section>

    <Section name="First, clear details" wide>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="max-w-[56ch] text-pretty leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8">The form asks for a concern in small, familiar pieces, so the model does not have to guess what someone meant.</p>
          <ul className="mt-8 border-t border-white/12">
            {["Age, gender, duration, and severity from 1 to 10", "25 common symptoms, and a line for anything missing", "Existing conditions, medication and notes, all optional", "The language the answer should be written in"].map((text) => <li key={text} className="border-b border-white/12 py-4 leading-7 text-[var(--metallic-silver)]">{text}</li>)}
          </ul>
        </div>
        <div className="max-h-[760px] overflow-hidden rounded-[3px] px-5 pt-5 sm:px-12 sm:pt-12" style={onGround(on)}><Picture shot={{ src: form.wide, size: [1760, 3000], alt: form.alt, narrow: { src: form.narrow, size: [960, 3440] } }} className="rounded-t-[3px]" /></div>
      </div>
    </Section>

    <Section name="Then, rules around the model"><Pairs items={rings.map(({ name, text }) => [name, text] as const)} /></Section>

    <Section name="Every answer has six parts" wide>
      <ul className="grid gap-x-12 gap-y-9 rounded-[3px] p-6 sm:grid-cols-2 sm:p-10 lg:grid-cols-3 lg:gap-y-14 lg:p-14" style={onGround(on)}>
        {answer.map(({ name, text }) => <li key={name}><h3 className="text-xl font-medium tracking-[-.02em]">{name}</h3><p className="mt-2 max-w-[38ch] text-pretty leading-7 text-[var(--soft)]">{text}</p></li>)}
      </ul>
      <p className="mt-6 max-w-[64ch] text-pretty leading-7 text-[#b7c1d2]">The software checks each part before showing it. A missing part is noted. An answer that cannot be read shows an error, never a guess.</p>
    </Section>

    <Section name="Four levels of urgency">
      <Pairs items={levels.map(({ name, says, also }) => [name, `${says} ${also}`.trim()] as const)} />
      <p className="mt-5 text-sm leading-6 text-[#aab5c7]">MediGuide’s own fixed wording. If the level is missing or unclear, it uses medium.</p>
    </Section>

    <Section name="The result" wide>
      <Plate on={on} shot={screen("summary", "Assessment results for a sample entry: urgency level low, and a summary of age, severity, symptoms and duration")} caption="A real screen with a sample entry." />
    </Section>
  </>,
  technologies: [["Python and Streamlit", "The application and its form"], ["OpenAI API", "Writes the information"], ["Structured output", "Six named parts, each checked before display"]],
  limits: ["It never gives a diagnosis, and its rules tell the model so.", "It is a prototype. It has not been clinically tested or approved.", "The model can be wrong. A qualified professional should always have the last word.", "Some screens of this project contain placeholder text where the AI’s answer would appear."],
  services: ["ai-integration"],
  related: ["finwise-ai", "alaya-eye-care"],
  application: "HealthApplication",
  contact: { name: "Need AI that knows its limits?", text: "Tell us what the answers would be used for and what a wrong one would cost. We design the checks from there." },
};
