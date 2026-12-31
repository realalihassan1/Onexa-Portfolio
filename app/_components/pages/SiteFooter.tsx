import { company } from "../../company";

function Logo({ className }: { className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small static brand file, no resizing needed
  return <img src="/onexa-logo.webp" alt="ONEXA" width={992} height={303} loading="lazy" decoding="async" className={className} />;
}

/** The footer of every page. On the home page, Home and Contact move within the page. */
export default function SiteFooter({ home = false }: { home?: boolean }) {
  const top = home ? "#home" : "/";
  return (
    <footer className="border-t border-white/10 py-10">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
        <div>
          <a href={top} aria-label="ONEXA home" className="inline-flex min-h-11 items-center"><Logo className="h-7 w-auto" /></a>
          <p className="mt-2 text-sm text-white/60">Technology. Creativity. Intelligence.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1 text-sm text-white/70">
          {[["Home", top], ["About", "/about"], ["Founders", "/founders"], ["Services", "/services"], ["Projects", "/projects"], ["Contact", "#contact"]].map(([name, link]) => (
            <a key={name} href={link} className="inline-flex min-h-11 items-center transition-colors hover:text-[var(--pure-white)]">{name}</a>
          ))}
          <a href={company.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-[var(--pure-white)]">LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a>
        </nav>
      </div>
      <div className="mt-8 flex flex-col justify-between gap-2 text-[13px] text-white/60 sm:flex-row">
        <span>Forward Deployed AI Engineering · {company.place}</span>
        <span>© 2026 ONEXA. All rights reserved.</span>
      </div>
    </footer>
  );
}
