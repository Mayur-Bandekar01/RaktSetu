"use client";

import { Ambulance, Baby, Flame, Shield, Siren } from "lucide-react";
import { EMERGENCY_CONTACTS } from "@/lib/constants";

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
