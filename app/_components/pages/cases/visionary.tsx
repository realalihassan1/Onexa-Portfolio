import { panels } from "../../projects/visionary/story";
import { grounds } from "../grounds";
import { onGround, Picture, Points, Prose, Section } from "../parts";
import type { CaseStudy } from "./types";

const on = grounds.visionary;

export const visionary: CaseStudy = {
  title: "ONEXA Visionary: Desktop Voice Assistant",
  description: "ONEXA Visionary is a desktop voice assistant in Python and PyQt6. It holds live spoken conversations through Google Gemini and takes files and typed commands.",
  lede: "A desktop assistant you talk to, with your files and commands in the same window.",
  opening: <Picture first shot={{ src: "/projects/visionary/interface.webp", size: [1048, 655], alt: "ONEXA Visionary: system gauges and status on the left, and a face made of points and lines, listening" }} className="rounded-[3px]" />,
  facts: [["Made by", "ONEXA"], ["Type", "Example project"], ["Runs on", "Windows desktop"], ["Voice engine", "Google Gemini Live"]],
  flow: { name: "From a spoken question to a spoken answer", steps: [
    ["person", "You speak", "Or type, or add a file."],
    ["ai", "Gemini Live listens", "While you are still speaking."],
    ["result", "The answer is spoken", "And can be interrupted at any time."],
  ] },
  body: <>
    <Section name="Talking and working happen in different windows">
      <Prose>
        <p>Most assistants are either a voice in a speaker or a chat box in a browser. Neither sits where the work is. To ask about a file, you first have to move it somewhere else.</p>
        <p>With Visionary we explored the opposite: an assistant that lives on the desktop, listens in real time, and has a place to put things.</p>
      </Prose>
    </Section>

    <Section name="Watch it start" wide>
      <figure>
        <div className="rounded-[3px] sm:p-8 lg:p-12" style={onGround(on)}>
          <video controls muted playsInline preload="none" poster="/projects/visionary/start-up.webp" width={1280} height={800} aria-label="Recording of ONEXA Visionary starting up. The face forms from points and lines, then begins to listen." className="mx-auto h-auto w-full max-w-[1100px] rounded-[3px]"><source src="/projects/visionary/start-up.mp4" type="video/mp4" /></video>
        </div>
        <figcaption className="mt-3 text-sm leading-6 text-[#aab5c7]">A recording of the real application. The face forms while it starts, then listens. The recording has no sound.</figcaption>
      </figure>
    </Section>

    <Section name="Four panels around one conversation" wide>
      <ul className="grid gap-px overflow-hidden rounded-[3px] sm:grid-cols-2" style={{ ...onGround(on), backgroundColor: "rgb(210 166 80 / 28%)" }}>
        {panels.map(({ id, title, text, src, size, alt }) => (
          <li key={id} className="flex flex-col justify-between gap-10 bg-[var(--ground)] p-6 sm:p-8 lg:p-12">
            <div className="flex min-h-[180px] items-center justify-center lg:min-h-[320px]"><Picture shot={{ src, size, alt }} className="max-w-[340px]" /></div>
            <div><h3 className="text-xl font-medium tracking-[-.02em]">{title}</h3><p className="mt-2 max-w-[44ch] text-pretty leading-7 text-[var(--soft)]">{text}</p></div>
          </li>
        ))}
      </ul>
    </Section>

    <Section name="How a conversation runs">
      <Prose>
        <p>Speech goes to the Google Gemini Live API as it is spoken, and the reply comes back as speech. An interrupt control stops an answer that has gone on long enough.</p>
        <p>The face is more than decoration. It shows when the assistant is listening, so you know when to speak.</p>
      </Prose>
    </Section>

    <Section name="What you can do with it"><Points items={["Hold a spoken conversation in real time", "Interrupt an answer, or turn the microphone off", "Type a command or a question instead of speaking", "Drop in a file or a folder to work with", "See processor and memory use, uptime and the active voice"]} /></Section>
  </>,
  technologies: [["Python", "The application and its connections"], ["PyQt6", "The desktop interface and its panels"], ["Google Gemini Live API", "Real-time speech in both directions"]],
  limits: ["It needs an internet connection, because the voice engine runs at Google.", "The graphics and temperature gauges showed no reading on the computer in these screens.", "It is a demonstration of what we can build, not a product on sale."],
  services: ["ai-integration", "custom-software-development"],
  related: ["opi", "face-recognition"],
  application: "UtilitiesApplication",
  contact: { name: "Should your software listen?", text: "Tell us who would speak to it, where they would be, and what they would need back. Voice is not always the right answer, and we will say so." },
};
