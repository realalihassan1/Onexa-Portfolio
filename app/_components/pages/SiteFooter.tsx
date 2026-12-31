import Link from "next/link";
import { company } from "../../company";
import { projects } from "../projects/projectsData";
import { serviceList } from "./serviceList";

function Logo({ className }: { className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small static brand file, no resizing needed
  return <img src="/onexa-logo.webp" alt="ONEXA" width={992} height={303} loading="lazy" decoding="async" className={className} />;
}

const link = "inline-flex min-h-11 items-center text-[15px] leading-5 text-white/70 transition-colors hover:text-[var(--pure-white)] lg:min-h-9";
const work = ["momentum-international", "cuibex-crm", "alaya-eye-care", "opi", "insight-crm"].map((slug) => projects.find((project) => project.slug === slug)!);
const offered = ["forward-deployed-ai-engineering", "ai-orchestration", "ai-agents", "ai-automation", "custom-software-development"].map((slug) => serviceList.find((service) => service.slug === slug)!);

/** The footer of every page. On the home page, Home moves within the page. */
export default function SiteFooter({ home = false }: { home?: boolean }) {
  const top = home ? "#home" : "/";
  const groups: [string, [string, string][]][] = [
    ["ONEXA", [["Home", top], ["About", "/about"], ["Founders", "/founders"], ["Contact", "#contact"]]],
    ["Projects", [...work.map(({ name, slug }): [string, string] => [name, `/projects/${slug}`]), ["All projects", "/projects"]]],
    ["Services", [...offered.map(({ name, slug }): [string, string] => [name, `/services/${slug}`]), ["All services", "/services"]]],
  ];
  return (
    <footer className="border-t border-white/10 pb-10 pt-12 lg:pt-16">
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <a href={top} aria-label="ONEXA home" className="inline-flex min-h-11 items-center"><Logo className="h-9 w-auto" /></a>
          <p className="mt-3 text-[15px] text-white/60">Technology. Creativity. Intelligence.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-[2fr_3fr_4fr]">
          {groups.map(([name, items]) => (
            <div key={name} className="last:max-sm:col-span-2">
              <p className="text-[15px] font-medium text-[var(--pure-white)]">{name}</p>
              <ul className="mt-2">
                {items.map(([label, href]) => <li key={label}>{href.startsWith("/") && href !== "/" ? <Link href={href} prefetch={false} className={link}>{label}</Link> : <a href={href} className={link}>{label}</a>}</li>)}
                {name === "ONEXA" && <li><a href={company.linkedin} target="_blank" rel="noopener noreferrer" className={`${link} gap-1.5`}>LinkedIn<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></li>}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mt-12 flex flex-col justify-between gap-2 text-[13px] text-white/60 sm:flex-row">
        <span>Forward Deployed AI Engineering · {company.place}</span>
        <span>© 2026 ONEXA. All rights reserved.</span>
      </div>
    </footer>
  );
}
