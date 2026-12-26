
import AboutTechnology from "./_components/AboutTechnology";
import ContactSection from "./_components/ContactLast";
import HeroSections from "./_components/HeroSections";
import OnexaIntro from "./_components/OnexaIntro";
import ProcessSection from "./_components/HowWeWork";
import SelectedWork from "./_components/SelectedWork";
import ServicesSection from "./_components/Services";

export default function Home() {
  return (
    <>
      <OnexaIntro />
      <div aria-hidden="true" className="h-[100svh] w-full shrink-0" />
      <main id="main-content" tabIndex={-1}>
        <HeroSections />
        <ServicesSection />
        <ProcessSection />
        <AboutTechnology />
         <SelectedWork />
        <ContactSection />
      </main>
    </>
  );
}
