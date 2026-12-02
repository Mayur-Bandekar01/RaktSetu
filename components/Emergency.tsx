"use client";

import { Ambulance, Baby, Building, Check, Copy, Droplet, Flame, MapPinned, Phone, Shield, Siren } from "lucide-react";
import { useState, type MouseEvent } from "react";
import useSWR from "swr";
import { copyText, prettyPhone, telHref } from "@/lib/client";
import { CITIES, EMERGENCY_CONTACTS, type City, type ServiceType } from "@/lib/constants";
import type { Service } from "@/lib/types";
import { useAppState } from "./AppState";
import { DEMO_CONTACT_MESSAGE } from "./DonorDirectory";
import { useToast } from "./Toast";
import { DemoTag, SectionHeading } from "./ui";

const ICONS = { "112": Siren, "108": Ambulance, "100": Shield, "101": Flame, "102": Baby } as const;
export const EMERGENCY = EMERGENCY_CONTACTS.map((c) => ({ ...c, Icon: ICONS[c.number] }));

/** Desktop: slim always-visible strip inside the sticky header. */
export function SosStrip() {
  return (
    <div className="hidden border-t border-primary/15 bg-primary-soft lg:block">
      <div className="container-x flex h-12 items-center gap-3 text-sm">
        <span className="flex items-center gap-2 font-semibold text-primary-text">
          <span aria-hidden className="relative flex size-2.5">
            <span className="animate-ping-soft absolute inset-0 rounded-full bg-primary" />
            <span className="relative size-2.5 rounded-full bg-primary" />
          </span>
          Emergency? Tap to call
        </span>
        <ul className="ml-auto flex items-center gap-1">
          {EMERGENCY.map(({ number, label, Icon }) => (
            <li key={number}>
              <a
                href={`tel:${number}`}
                aria-label={`Call ${number}, ${label}`}
                className="flex h-12 items-center gap-1.5 rounded-lg px-2.5 font-medium transition-colors hover:bg-primary-soft"
              >
                <Icon aria-hidden className="size-4 text-primary-text" />
                <span className="font-display font-bold">{number}</span>
                <span className="text-muted">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Mobile/tablet: sticky bottom bar with one-tap emergency numbers. */
export function SosBar() {
  return (
    <nav
      aria-label="Emergency numbers"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line-strong bg-surface-strong pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5 gap-1 p-1.5">
        {EMERGENCY.map(({ number, label, short, Icon }) => (
          <li key={number}>
            <a
              href={`tel:${number}`}
              aria-label={`Call ${number}, ${label}`}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:scale-95 ${
                number === "112" ? "bg-primary text-white" : "hover:bg-primary-soft"
              }`}
            >
              <Icon aria-hidden className={`size-5 ${number === "112" ? "" : "text-primary-text"}`} />
              <span className="font-display text-sm leading-none font-bold">{number}</span>
              <span className={`text-[10px] leading-none ${number === "112" ? "text-white/90" : "text-muted"}`}>
                {short}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const SERVICE_META: Record<ServiceType, { label: string; Icon: typeof Building; query: string }> = {
  hospital: { label: "Hospital", Icon: Building, query: "hospital" },
  blood_bank: { label: "Blood bank", Icon: Droplet, query: "blood bank" },
  ambulance: { label: "Ambulance", Icon: Ambulance, query: "ambulance service" },
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title="Copy number"
      className="btn btn-secondary btn-icon"
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
          toast(`Copied ${text}`);
        } else toast("Couldn’t copy. Please note the number manually.", "error");
      }}
    >
      {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
    </button>
  );
}

/** Full emergency section: national helplines plus nearby (sample) services per city. */
export function EmergencySection() {
  const { filters } = useAppState();
  const toast = useToast();
  const [picked, setPicked] = useState<City | "" | null>(null);
  const city = picked ?? filters.city; // follows the directory's city until the user picks one here
  const { data, error } = useSWR<{ services: Service[] }>(`/api/services${city ? `?city=${city}` : ""}`);

  const guardDemo = (s: Service) => (e: MouseEvent) => {
    if (!s.is_demo) return;
    e.preventDefault();
    toast(DEMO_CONTACT_MESSAGE, "info");
  };

  return (
    <section id="emergency" aria-labelledby="emergency-title" className="container-x py-14 sm:py-20">
      <SectionHeading id="emergency-title" eyebrow={<><Siren aria-hidden className="size-3.5" /> Emergency</>} title="Help, one tap away">
        National helplines are toll-free from any phone. In a life-threatening emergency, call 112 first.
      </SectionHeading>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {EMERGENCY.map(({ number, label, Icon }) => (
          <li key={number} className={`glass flex flex-col gap-3 p-4 ${number === "112" ? "border-primary/50 ring-1 ring-primary/30" : ""}`}>
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-text">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl leading-none font-bold">{number}</p>
                <p className="mt-1 text-sm text-muted">{label}</p>
              </div>
            </div>
            <div className="mt-auto grid grid-cols-[1fr_auto] gap-2">
              <a href={`tel:${number}`} className={`btn ${number === "112" ? "btn-primary" : "btn-secondary"}`} aria-label={`Call ${number}, ${label}`}>
                <Phone aria-hidden className="size-4" /> Call
              </a>
              <CopyButton text={number} label={`Copy ${number}`} />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
          <MapPinned aria-hidden className="size-5 text-primary-text" /> Nearby services
        </h3>
        <div>
          <label htmlFor="services-city" className="label">
            City
          </label>
          <select id="services-city" value={city} onChange={(e) => setPicked(e.target.value as City | "")} className="input sm:w-48">
            <option value="">All cities</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">Sample listings for the demo. The map button searches real places near that area.</p>

      {error && !data ? (
        <p className="mt-4 text-sm text-muted">Couldn’t load services: {error.message}</p>
      ) : !data ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-busy="true" aria-label="Loading services">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="skeleton h-36" />
          ))}
        </ul>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {data.services.map((s) => {
            const meta = SERVICE_META[s.type];
            const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${meta.query} near ${s.locality}, ${s.city}`)}`;
            return (
              <li key={s.id} className="scroll-reveal glass flex flex-col gap-3 p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-info-soft text-info">
                    <meta.Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-sm text-muted">
                      {meta.label} · {s.locality}, {s.city}
                    </p>
                    <p className="mt-1 text-sm font-medium tabular-nums">{prettyPhone(s.phone)}</p>
                  </div>
                  {s.is_demo && <DemoTag />}
                </div>
                <div className="mt-auto grid grid-cols-[1fr_1fr_auto] gap-2">
                  <a href={telHref(s.phone)} onClick={guardDemo(s)} className="btn btn-secondary px-2" aria-label={`Call ${s.name}`}>
                    <Phone aria-hidden className="size-4" /> Call
                  </a>
                  <a href={maps} target="_blank" rel="noopener noreferrer" className="btn btn-secondary px-2" aria-label={`Find ${meta.label.toLowerCase()}s near ${s.locality} on Google Maps`}>
                    <MapPinned aria-hidden className="size-4" /> Map
                  </a>
                  <CopyButton text={s.phone} label={`Copy number of ${s.name}`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
