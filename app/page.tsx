import { DbBanner } from "@/components/DbBanner";
import { DonorDirectory } from "@/components/DonorDirectory";
import { EmergencySection, SosBar } from "@/components/Emergency";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { RegisterSection } from "@/components/RegisterSection";
import { RequestBoard } from "@/components/RequestBoard";

export default function Home() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div id="top" />
      <DbBanner />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <DonorDirectory />
        <RequestBoard />
        <RegisterSection />
        <EmergencySection />
      </main>
      <SosBar />
    </>
  );
}
