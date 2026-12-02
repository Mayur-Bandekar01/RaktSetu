import { DbBanner } from "@/components/DbBanner";
import { DonorDirectory } from "@/components/DonorDirectory";
import { SosBar } from "@/components/Emergency";
import { Header } from "@/components/Header";
import { RegisterSection } from "@/components/RegisterSection";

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
        <DonorDirectory />
        <RegisterSection />
      </main>
      <SosBar />
    </>
  );
}
