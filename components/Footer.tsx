import { Droplet, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-8 border-t border-line">
      <div className="container-x py-10">
        <p className="glass-strong flex flex-col gap-3 border-l-4 border-l-primary p-4 font-semibold sm:flex-row sm:items-center sm:justify-between">
          <span>In a life-threatening emergency, call 112 first.</span>
          <a href="tel:112" className="btn btn-primary" aria-label="Call 112, national emergency number">
            <Phone aria-hidden className="size-4" /> Call 112
          </a>
        </p>
        <div className="mt-8 flex flex-col gap-6 text-sm text-muted sm:flex-row sm:justify-between">
          <div className="max-w-md">
            <p className="flex items-center gap-2 font-display text-base font-bold text-fg">
              <Droplet aria-hidden className="size-4 text-primary-text" fill="currentColor" /> RaktSetu
            </p>
            <p className="mt-2">
              A neighbourhood bridge between people who need blood and people who can give it. RaktSetu does not verify
              donors’ medical eligibility; the blood bank always makes the final decision.
            </p>
          </div>
          <div className="max-w-sm">
            <p>Entries marked “Sample” are fictional demo data with fake phone numbers. Service listings are not real hospitals.</p>
            <p className="mt-2">Built for Problem 08 · Neighborhood Emergency &amp; Blood Donor Network.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
