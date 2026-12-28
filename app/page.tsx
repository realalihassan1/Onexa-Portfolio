
import AboutTechnology from "./_components/AboutTechnology";
import ContactSection from "./_components/ContactLast";
import Gateway from "./_components/Gateway";
import HeroSections from "./_components/HeroSections";
import OnexaIntro from "./_components/OnexaIntro";
import ProcessSection from "./_components/HowWeWork";
import ProjectUniverse from "./_components/projects/ProjectUniverse";
import ServicesSection from "./_components/Services";

export default function Home() {
  return (
    <>
      <OnexaIntro />
      <div aria-hidden="true" className="h-[100svh] w-full shrink-0" />
      <main id="main-content" tabIndex={-1}>
        <HeroSections />
        <Gateway />
        <ServicesSection />
        <ProcessSection />
        <AboutTechnology />
        <ProjectUniverse />
        <ContactSection />
      </main>
    </>
  );
}
