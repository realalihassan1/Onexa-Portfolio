import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { company } from "../../company";
import { CONTACT_EMAIL } from "../../siteInfo";
import SiteFooter from "./SiteFooter";

/** Shared parts of the pages beyond the home page. All of them are rendered on the server. */

export const edge = "px-5 sm:px-8 lg:px-[5vw]";
export const title = "text-balance font-medium leading-[.98] tracking-[-.045em]";
export const heading = "text-balance text-[clamp(1.6rem,2.6vw,2.5rem)] font-medium leading-[1.08] tracking-[-.03em] text-[var(--pure-white)]";
/** The heading of a chapter beside the 3D. */
export const large = "text-balance text-[clamp(2.1rem,3.9vw,4rem)] font-medium leading-[1.02] tracking-[-.04em] text-[var(--pure-white)]";
export const copy = "max-w-[64ch] text-pretty text-base leading-7 text-[#b7c1d2] lg:text-[17px] lg:leading-8";
export const textLink = "inline-flex min-h-11 items-center text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-[var(--cyan-blue)]";

/** The colours a project brings with it from the Project Universe. */
export type Ground = { ground: string; ink: string; soft: string; line: string };
export const onGround = ({ ground, ink, soft, line }: Ground) => ({ "--ground": ground, "--ink": ink, "--soft": soft, "--line": line, backgroundColor: ground, color: ink }) as CSSProperties;

export type Shot = { src: string; size: [number, number]; alt: string; /** The same screen on a phone. */ narrow?: { src: string; size: [number, number] } };

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function Picture({ shot, className = "", first = false }: { shot: Shot; className?: string; /** Loads at once, for the picture a page opens with. */ first?: boolean }) {
  return (
    <picture className="contents">
      {shot.narrow && <source media="(max-width: 639px)" srcSet={shot.narrow.src} width={shot.narrow.size[0]} height={shot.narrow.size[1]} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- files are supplied ready-sized, with their dimensions */}
      <img src={shot.src} alt={shot.alt} width={shot.size[0]} height={shot.size[1]} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} decoding="async" className={`h-auto w-full ${className}`} />
    </picture>
  );
}

/** The way back, above a page's title. Takes its colours from the ground it lies on. */
export function Breadcrumbs({ parent, name }: { parent: { name: string; path: string }; name: string }) {
  const link = "inline-flex min-h-11 items-center underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current";
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-[var(--soft,#aab5c7)]">
      <ol className="flex flex-wrap items-center gap-x-2.5">
        <li className="flex items-center gap-2.5"><a href="/" className={link}>Home</a><span aria-hidden="true">/</span></li>
        <li className="flex items-center gap-2.5"><Link href={parent.path} className={link}>{parent.name}</Link><span aria-hidden="true">/</span></li>
        <li aria-current="page" className="text-[var(--ink,var(--metallic-silver))]">{name}</li>
      </ol>
    </nav>
  );
}

/** A heading on the left with its content beside it, or above it when `wide`. */
export function Section({ name, children, wide = false, className = "" }: { name: string; children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <section className={`arrive border-t border-white/12 py-12 lg:py-20 ${wide ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16"} ${className}`}>
      <h2 className={`${heading} ${wide ? "max-w-[22ch]" : "max-w-[14ch]"}`}>{name}</h2>
      <div className={wide ? "mt-8 lg:mt-12" : "mt-6 lg:mt-1"}>{children}</div>
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className={`space-y-5 ${copy}`}>{children}</div>;
}

/** Terms with their explanations, as a ruled list. */
export function Pairs({ items, ordered = false }: { items: readonly (readonly [string, string])[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className="border-t border-white/12">
      {items.map(([name, text], i) => (
        <li key={name} className="grid gap-x-10 gap-y-1.5 border-b border-white/12 py-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:py-6">
          <h3 className="flex gap-4 text-lg font-medium leading-7 tracking-[-.015em] text-[var(--pure-white)]">{ordered && <span aria-hidden="true" className="w-5 shrink-0 tabular-nums text-[var(--cool-steel)]">{i + 1}</span>}{name}</h3>
          <p className="max-w-[60ch] text-pretty leading-7 text-[#b7c1d2]">{text}</p>
        </li>
      ))}
    </List>
  );
}

/** Short points without explanations. */
export function Points({ items }: { items: readonly string[] }) {
  return <ul className="border-t border-white/12">{items.map((item) => <li key={item} className="max-w-none border-b border-white/12 py-4 text-pretty leading-7 text-[var(--metallic-silver)] lg:text-[17px]">{item}</li>)}</ul>;
}

/** A real screen lying on its project's ground. */
export function Plate({ shot, on, caption, className = "", inner = "" }: { shot: Shot; on: Ground; caption?: string; className?: string; inner?: string }) {
  return (
    <figure className={className}>
      <div className="rounded-[3px] p-4 sm:p-8 lg:p-10" style={onGround(on)}><div className="screen-arrive"><Picture shot={shot} className={`mx-auto rounded-[3px] ${inner}`} /></div></div>
      {caption && <figcaption className="mt-3 max-w-[70ch] text-sm leading-6 text-[#aab5c7]">{caption}</figcaption>}
    </figure>
  );
}

/** Closes every page: the invitation to write, then the footer. */
export function PageEnd({ name, text, subject }: { name: string; text: string; subject: string }) {
  return (
    <div className={edge}>
      <section id="contact" aria-labelledby="contact-title" className="border-t border-white/12 py-16 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16 lg:py-28">
        <h2 id="contact-title" className={`${title} max-w-[16ch] text-[clamp(2.2rem,5vw,4.5rem)] text-[var(--pure-white)]`}>{name}</h2>
        <div className="mt-6 lg:mt-2">
          <p className={copy}>{text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`} className="button button-primary">Write to us<span aria-hidden="true">→</span></a>
            <a href="/#contact" className="button button-secondary">Use the inquiry form</a>
          </div>
          <p className="mt-6 text-[15px] leading-7 text-[#aab5c7]">{CONTACT_EMAIL}<br />{company.place} · Working worldwide</p>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
