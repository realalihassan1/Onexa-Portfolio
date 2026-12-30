import Link from "next/link";
import { edge, PageEnd, textLink, title } from "./_components/pages/parts";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1}>
      <div className={`${edge} pb-20 pt-[168px] lg:pb-32 lg:pt-[220px]`}>
        <h1 className={`${title} max-w-[14ch] text-[clamp(2.6rem,7vw,6.6rem)] text-[var(--pure-white)]`}>There is no page here.</h1>
        <p className="mt-6 max-w-[48ch] text-pretty text-lg leading-8 text-[#b7c1d2]">The address may have a typing mistake, or the page may have moved.</p>
        <p className="mt-6 flex flex-wrap gap-x-8"><a href="/" className={textLink}>Home</a><Link href="/projects" className={textLink}>Projects</Link><Link href="/services" className={textLink}>Services</Link></p>
      </div>
      <PageEnd name="Looking for something?" text="Tell us what you expected to find and we will point you to it." subject="Question about the ONEXA website" />
    </main>
  );
}
