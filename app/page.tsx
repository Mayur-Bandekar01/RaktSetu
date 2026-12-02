import { DbBanner } from "@/components/DbBanner";
import { DonorDirectory } from "@/components/DonorDirectory";
import { EmergencySection, SosBar } from "@/components/Emergency";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { RegisterSection } from "@/components/RegisterSection";
import { RequestBoard } from "@/components/RequestBoard";

export default function Home() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div id="top" />
      <div aria-hidden className="scroll-progress" />
      <DbBanner />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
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
