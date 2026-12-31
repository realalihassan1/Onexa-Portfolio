import { media, states } from "../../projects/face/story";
import { grounds } from "../grounds";
import { onGround, Picture, Plate, Points, Prose, Section } from "../parts";
import type { CaseStudy } from "./types";

const on = grounds["face-recognition"];

export const face: CaseStudy = {
  title: "Face Recognition Attendance with Blink Check",
  description: "An attendance system in Python that recognizes enrolled students by face and marks them present only after they blink. See the recording and how it works.",
  lede: "Attendance by face. The software recognizes you, then waits until you blink.",
  opening: (
    <figure>
      <video controls muted playsInline preload="none" poster={media.poster} width={1104} height={620} aria-label="Recording of the software: two people are framed, asked to blink and marked present. Their names are covered." className="h-auto w-full rounded-[3px]"><source src={media.video} type="video/mp4" /></video>
      <figcaption className="mt-3 text-sm leading-6 text-[var(--soft)]">A recording of the software. Names are hidden.</figcaption>
    </figure>
  ),
  facts: [["Made by", "ONEXA"], ["Type", "Example project"], ["Field", "Computer vision"], ["Used for", "Classroom attendance"]],
  flow: { name: "From a face to a mark in the roster", steps: [
    ["person", "A student is enrolled", "Once, by face."],
    ["ai", "The camera recognizes a face", "And compares it with those enrolled."],
    ["code", "A blink is counted", "A match alone marks nobody present."],
    ["result", "The entry is marked", "And the count goes up."],
  ] },
  body: <>
    <Section name="Calling the register, every time">
      <Prose>
        <p>Taking attendance means identifying people one by one and writing each name down. It is slow at the start of every session, and a paper list is easy to get wrong.</p>
        <p>A camera can do the identifying. But a camera can also be shown a photograph. This project was about handling both.</p>
      </Prose>
    </Section>

    <Section name="Found, matched, then a blink" wide>
      <ol className="grid gap-px overflow-hidden rounded-[3px] bg-white/12 md:grid-cols-3">
        {states.map(({ name, text, color }) => (
          <li key={name} className="p-6 sm:p-8 lg:min-h-[280px] lg:p-10" style={onGround(on)}>
            <span className="inline-block border-l-[3px] pl-3 font-mono text-[15px] leading-6" style={{ borderColor: color }}>{name}</span>
            <p className="mt-6 max-w-[22ch] text-pretty text-xl font-medium leading-[1.3] tracking-[-.02em] lg:mt-14 lg:text-2xl">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-[64ch] text-pretty leading-7 text-[#b7c1d2]">These are the three messages the software shows on screen. It measures how open each eye is and counts blinks. A match alone never marks anyone present.</p>
    </Section>

    <Section name="One face among the enrolled" wide>
      <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <Plate on={on} shot={{ src: media.roster, size: [755, 474], alt: "The roster with eight enrolled students. Their names and numbers are covered." }} />
        <div className="space-y-5 text-pretty leading-7 text-[#b7c1d2] lg:pt-4 lg:text-[17px] lg:leading-8">
          <p>Students are enrolled by face once and appear in a roster. When the camera recognizes one of them, that student’s entry is the one marked present.</p>
          <p>A session starts with one line: an optional room, and the number of minutes after which someone counts as late. The count then follows as each student is marked.</p>
          <Picture shot={{ src: media.session, size: [893, 128], alt: "Starting a session: a field for the room, late after 15 minutes, and a button that opens the camera" }} className="mt-8 rounded-[3px]" />
        </div>
      </div>
    </Section>

    <Section name="What it can do"><Points items={["Enroll students by face", "Recognize more than one person in the picture at a time", "Ask for a blink before marking anyone", "Tell late arrivals from those on time", "Keep a list of earlier sessions"]} /></Section>
  </>,
  technologies: [["Python", "The recognition and the attendance records"], ["Computer vision", "Finds faces and measures the opening of each eye"], ["Facial recognition", "Compares a face with those enrolled"]],
  limits: ["A blink makes a printed photo much less useful. It is not a complete defence against every trick, such as a video.", "We give no recognition accuracy here.", "Faces are sensitive data. Real use needs clear consent and rules for storage and deletion.", "It is a project that explores the technique, not a product on sale."],
  services: ["custom-software-development", "ai-integration"],
  related: ["onexa-visionary", "alaya-eye-care"],
  application: "EducationalApplication",
  contact: { name: "Something a camera could check?", text: "Describe what a person looks for today and what happens when they find it. We will start with whether a camera should be doing it at all." },
};
