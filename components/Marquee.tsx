import { Droplet } from "lucide-react";

// General awareness facts only; no medical advice beyond what the rest of the app already states.
const FACTS = [
  "O- can give to every blood group",
  "AB+ can receive from every group",
  "One donation can help up to three patients",
  "Wait about 90 days between whole-blood donations",
  "Donating takes around 10 minutes",
  "Blood can’t be manufactured, only donated",
];

/** Infinite facts ticker. The list is rendered twice so the loop is seamless; the copy is hidden from screen readers. */
export function Marquee() {
  return (
    <section aria-label="Blood donation facts" className="marquee relative border-y border-line bg-surface/60 py-3 backdrop-blur">
      <div className="marquee-track flex w-max gap-8">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 gap-8">
            {FACTS.map((f) => (
              <li key={f} className="flex items-center gap-3 font-display text-sm font-semibold whitespace-nowrap text-muted sm:text-base">
                <Droplet aria-hidden className="size-4 text-primary" fill="currentColor" />
                {f}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
