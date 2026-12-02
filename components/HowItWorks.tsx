import { Check, Droplet, MessageCircle, Search, ToggleRight } from "lucide-react";
import { BLOOD_GROUPS, CAN_RECEIVE_FROM } from "@/lib/compatibility";
import { SectionHeading } from "./ui";

const STEPS = [
  { Icon: Search, title: "Search nearby", text: "Pick the blood group and city. Turn on compatible donors to widen the search safely." },
  { Icon: MessageCircle, title: "Reach out fast", text: "Call or WhatsApp a donor directly, or post an urgent request and share it in your groups." },
  { Icon: ToggleRight, title: "Donors stay current", text: "Donors flip their availability with one tap, so the list shows who can actually help today." },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="container-x py-14 sm:py-20">
      <SectionHeading id="how-title" eyebrow="How it works" title="Three steps from panic to a phone call" />
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map(({ Icon, title, text }, i) => (
          <li key={title} className="scroll-reveal glass relative p-5">
            <span aria-hidden className="absolute top-4 right-5 font-display text-4xl font-extrabold text-line-strong">
              {i + 1}
            </span>
            <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary-text">
              <Icon aria-hidden className="size-5" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>

      <div className="glass mt-8 p-4 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Droplet aria-hidden className="size-5 text-primary-text" /> Who can give to whom
        </h3>
        <p className="mt-1 text-sm text-muted">
          Red-cell compatibility, general guidance only. The blood bank always cross-matches before a transfusion.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[19rem] border-separate border-spacing-1 text-center text-xs sm:text-sm">
            <caption className="sr-only">Rows are patients (recipients), columns are donors. A tick means compatible.</caption>
            <thead>
              <tr>
                <th scope="col" className="p-1 text-left text-[11px] font-medium text-muted sm:text-xs">
                  Patient ↓ / Donor →
                </th>
                {BLOOD_GROUPS.map((d) => (
                  <th key={d} scope="col" className="p-1 font-display font-bold">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BLOOD_GROUPS.map((r) => (
                <tr key={r}>
                  <th scope="row" className="p-1 text-left font-display font-bold">
                    {r}
                  </th>
                  {BLOOD_GROUPS.map((d) => {
                    const ok = CAN_RECEIVE_FROM[r].includes(d);
                    return (
                      <td key={d} className={`h-8 rounded-md ${ok ? "bg-ok-soft text-ok" : "bg-elev text-muted"}`}>
                        {ok ? <Check aria-label="Compatible" className="mx-auto size-4" /> : <span className="sr-only">Not compatible</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
