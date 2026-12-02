import { DbBanner } from "@/components/DbBanner";
import { DonorDirectory } from "@/components/DonorDirectory";
import { EmergencySection, SosBar } from "@/components/Emergency";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { IntroLoader } from "@/components/IntroLoader";
import { Marquee } from "@/components/Marquee";
import { Spotlight } from "@/components/Spotlight";
import { RegisterSection } from "@/components/RegisterSection";
import { RequestBoard } from "@/components/RequestBoard";

export default function Home() {
  return (
    <>
      <IntroLoader />
      <Spotlight />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div id="top" />
      <div aria-hidden className="scroll-progress" />
      <DbBanner />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Marquee />
        <DonorDirectory />
        <RequestBoard />
        <RegisterSection />
        <EmergencySection />
        <HowItWorks />
      </main>
      <Footer />
      <SosBar />
    </>
  );
}
