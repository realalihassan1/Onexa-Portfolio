"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { hasWebGL, SceneBoundary } from "./Services";
import { useSceneVisibility } from "./useSceneVisibility";

const ContactWorld = dynamic(() => import("./ContactWorld"), { ssr: false });

const CONTACT_EMAIL = "itsah.onexa@gmail.com";
const SERVICES = ["Web Development", "AI Solutions", "AI Agents & Automation", "UI/UX Design", "Custom Software", "Other"];

/** The sculpture as a drawing, for browsers without WebGL. */
function StaticAperture() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[76px] flex items-center justify-center lg:right-[47%]">
      <svg viewBox="-120 -120 240 240" className="h-[88%] max-h-[620px]" fill="none">
        <ellipse rx="116" ry="34" stroke="#8995A8" strokeWidth=".5" transform="rotate(-24)" />
        <ellipse rx="112" ry="46" stroke="#8995A8" strokeWidth=".4" transform="rotate(32)" />
        {Array.from({ length: 9 }, (_, i) => {
          const half = 78 * 0.82 ** i;
          const short = half * 0.52;
          return <path key={i} transform={`translate(${i * 2.4} ${-i * 1.6}) rotate(${-i * 13})`} d={`M${half} ${half * 0.12}V${short}L${short} ${half}H${-short}L${-half} ${short}V${-short}L${-short} ${-half}H${short}L${half} ${-short}V${-half * 0.08}`} stroke={i % 2 ? "#4d5d78" : "#E5EAF3"} strokeWidth={half * (i % 2 ? 0.15 : 0.08)} strokeOpacity={i % 2 ? 0.55 : 0.9} />;
        })}
      </svg>
    </div>
  );
}

type Inquiry = { name: string; email: string; company: string; service: string; message: string };
type Status = "idle" | "prepared" | "copied" | "copy-failed";

const asText = (form: Inquiry) =>
  `Name: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company || "Not provided"}\nService: ${form.service}\n\nProject Details:\n${form.message}`;

const field = "w-full border-b border-white/20 bg-transparent py-2.5 text-base text-[var(--pure-white)] !outline-none transition-[border-color,box-shadow] placeholder:text-white/40 focus:border-[var(--cyan-blue)] focus:shadow-[0_1px_0_0_var(--cyan-blue)] sm:text-sm";
const label = "block text-xs text-[#aab5c7]";
const action = "group inline-flex min-h-14 items-center justify-between gap-8 rounded-full bg-[var(--bright-blue)] px-7 text-sm font-medium text-white transition-colors duration-300 hover:bg-[var(--electric-blue)]";

/** There is no server behind this form: it hands a finished message to the visitor's own email app. */
function InquiryForm({ form, setForm, onClose }: { form: Inquiry; setForm: (form: Inquiry) => void; onClose: () => void }) {
  const [status, setStatus] = useState<Status>("idle");
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, []);

  const change = (key: keyof Inquiry) => (event: { target: { value: string } }) => { setForm({ ...form, [key]: event.target.value }); setStatus("idle"); };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Project Inquiry - ${form.service}`)}&body=${encodeURIComponent(asText(form))}`;
    setStatus("prepared");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${CONTACT_EMAIL}\nSubject: Project Inquiry - ${form.service}\n\n${asText(form)}`);
      setStatus("copied");
    } catch {
      setStatus("copy-failed");
    }
  };

  return (
    <form id="contact-inquiry" onSubmit={submit} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }} aria-labelledby="inquiry-title">
      <div className="mb-6 flex items-center justify-between gap-6">
        <h3 id="inquiry-title" className="text-2xl font-medium tracking-[-.02em] text-[var(--pure-white)]">Tell us about your idea.</h3>
        <button type="button" onClick={onClose} className="-mr-3 min-h-11 shrink-0 px-3 text-xs text-[#aab5c7] transition-colors hover:text-[var(--pure-white)]"><span aria-hidden="true">← </span>Back</button>
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={label}>Your Name</label>
          <input ref={first} required id="contact-name" type="text" autoComplete="name" placeholder="John Doe" value={form.name} onChange={change("name")} className={field} />
        </div>
        <div>
          <label htmlFor="contact-email" className={label}>Email Address</label>
          <input required id="contact-email" type="email" autoComplete="email" placeholder="john@company.com" value={form.email} onChange={change("email")} className={field} />
        </div>
        <div>
          <label htmlFor="contact-company" className={label}>Company <span className="text-white/45">(optional)</span></label>
          <input id="contact-company" type="text" autoComplete="organization" placeholder="Company name" value={form.company} onChange={change("company")} className={field} />
        </div>
        <div>
          <label htmlFor="contact-service" className={label}>What are you looking for?</label>
          <select id="contact-service" value={form.service} onChange={change("service")} className={`${field} [&>option]:bg-[var(--secondary-navy)]`}>
            {SERVICES.map((service) => <option key={service}>{service}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className={label}>Tell us about your project</label>
          {/* Longer messages are cut off or refused when passed to some email apps. */}
          <textarea required id="contact-message" rows={3} maxLength={1200} placeholder="I have an idea for..." value={form.message} onChange={change("message")} className={`${field} resize-none`} />
        </div>
      </div>

      <button type="submit" className={`${action} mt-7 w-full`}>Send Project Inquiry<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button>

      <div role="status" className="mt-4 min-h-[60px] text-xs leading-5 text-[#aab5c7]">
        {status === "idle" && "This opens your email app with your message ready to send."}
        {status === "prepared" && <span className="text-[var(--metallic-silver)]">Your email app should now be open with your message. Press send there to reach us.</span>}
        {status === "copied" && <span className="text-[var(--metallic-silver)]">Copied. Paste it into an email to {CONTACT_EMAIL}.</span>}
        {status === "copy-failed" && <span className="text-[var(--metallic-silver)]">Copying was blocked by your browser. Please write to {CONTACT_EMAIL}.</span>}
        {status !== "idle" && <> <button type="button" onClick={copy} className="inline-flex min-h-8 items-center text-[var(--metallic-silver)] underline decoration-white/30 underline-offset-4 hover:decoration-current">{status === "copied" ? "Copy again" : "Nothing opened? Copy your message"}</button></>}
      </div>
    </form>
  );
}

function Logo({ className }: { className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small static brand file, no resizing needed
  return <img src="/onexa-logo.png" alt="ONEXA" width={992} height={303} loading="lazy" decoding="async" className={className} />;
}

export default function ContactSection() {
  const reducedMotion = Boolean(useReducedMotion());
  const scene = useSceneVisibility<HTMLDivElement>();
  const stage = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const arrival = useRef(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [writing, setWriting] = useState(false);
  // Kept here so nothing typed is lost when the form is closed and reopened.
  const [form, setForm] = useState<Inquiry>({ name: "", email: "", company: "", service: SERVICES[0], message: "" });

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    const update = () => {
      if (!stage.current) return;
      const top = stage.current.getBoundingClientRect().top / window.innerHeight;
      arrival.current = Math.min(1, Math.max(0, (0.95 - top) / 0.75));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const close = () => {
    setWriting(false);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  };

  // The menu lands 2px inside the section: at its exact edge, the 3D scene above would keep drawing too.
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-[calc(-5rem-2px)] overflow-hidden bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={stage} className="relative isolate lg:min-h-[100svh]">
        {/* One continuous space: on wide screens it also runs behind the text. */}
        <div ref={scene.ref} className="relative h-[54svh] min-h-[300px] w-full lg:absolute lg:inset-0 lg:h-auto">
          {webgl === false && <StaticAperture />}
          {webgl && scene.shouldRender && (
            <SceneBoundary fallback={<StaticAperture />}>
              <ContactWorld arrival={arrival} reducedMotion={reducedMotion} engaged={writing} active={scene.visible} />
            </SceneBoundary>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--midnight-black)] to-transparent" />
        </div>

        <div className="relative z-10 px-5 pb-14 pt-6 sm:px-8 lg:ml-auto lg:flex lg:min-h-[100svh] lg:w-[46%] lg:flex-col lg:justify-center lg:pb-12 lg:pl-0 lg:pr-[6vw] lg:pt-[100px]">
          <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${writing ? "mb-7" : "mb-8 lg:mb-[6vh]"}`}>
            <Logo className="h-auto w-[124px]" />
            <span aria-hidden="true" className="hidden h-5 w-px bg-white/20 sm:block" />
            <p className="text-xs text-[#aab5c7]">One Vision. Next Generation.</p>
          </div>

          <h2 id="contact-title" className={writing ? "sr-only" : "text-[clamp(2.9rem,13vw,5rem)] font-medium leading-[.98] tracking-[-.045em] text-[var(--pure-white)] lg:text-[clamp(3.5rem,5.9vw,7rem)]"}>Let&apos;s build<br />what&apos;s next.</h2>

          {writing ? <InquiryForm form={form} setForm={setForm} onClose={close} /> : (
            <div>
              <p className="mt-6 max-w-md text-base leading-7 text-[#aab5c7] lg:mt-8">Have an idea, a challenge, or a vision? Let&apos;s talk about how we can bring it to life.</p>

              <div className="mt-9 lg:mt-[5vh]">
                <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[var(--electric-blue)]">Email</p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="mt-1 inline-flex min-h-11 items-center text-lg text-[var(--pure-white)] underline decoration-white/25 decoration-1 underline-offset-8 transition-colors hover:decoration-[var(--electric-blue)] sm:text-xl">{CONTACT_EMAIL}</a>
                <p className="mt-2 text-sm text-[var(--cool-steel)]">Pakistan · Working Worldwide</p>
              </div>

              <button ref={opener} type="button" onClick={() => setWriting(true)} className={`${action} mt-9 w-full sm:w-auto lg:mt-[5vh]`}>Start a Conversation<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button>
            </div>
          )}
        </div>
      </div>

      {/* Brand signature, leading into the site footer. */}
      <div className="px-5 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-6 pb-10 pt-6 sm:gap-10 lg:pb-14">
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
            <div className="text-center">
              <Logo className="mx-auto h-auto w-[170px] sm:w-[220px]" />
              <p className="mt-4 text-xs tracking-[.08em] text-[#aab5c7]">One Vision. Next Generation.</p>
            </div>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
          </div>

        <footer className="py-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">

            <div>
              <a href="#home" aria-label="ONEXA home" className="inline-flex min-h-11 items-center">
                <Logo className="h-7 w-auto" />
              </a>

              <p className="mt-3 text-xs text-white/35">
                Technology. Creativity. Intelligence.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-7 gap-y-4 text-xs text-white/45">
              {[
                ["Home", "#home"],
                ["Services", "#services"],
                ["About", "#about"],
                ["Contact", "#contact"],
              ].map(([name, link]) => (
                <a
                  key={name}
                  href={link}
                  className="transition-colors hover:text-[var(--electric-blue)]"
                >
                  {name}
                </a>
              ))}
            </div>

            <span className="text-xs text-white/30">
            © 2026 ONEXA. All rights reserved.
            </span>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[10px] uppercase tracking-[0.15em] text-white/25 sm:flex-row">
            <span>Designed with purpose. Built for tomorrow.</span>
          </div>
        </footer>
        </div>
      </div>
    </section>
  );
}
