"use client";

import { Droplet, Menu, Moon, Sun, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { STORAGE } from "@/lib/client";
import { SosStrip } from "./Emergency";

const NAV = [
  ["#donors", "Find donors"],
  ["#requests", "Urgent requests"],
  ["#register", "Become a donor"],
  ["#emergency", "Emergency"],
  ["#how", "How it works"],
] as const;

function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => true);
  const toggle = () => {
    document.documentElement.classList.toggle("dark", !dark);
    try {
      localStorage.setItem(STORAGE.theme, dark ? "light" : "dark");
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="btn btn-ghost btn-icon"
    >
      {dark ? <Sun aria-hidden className="size-5" /> : <Moon aria-hidden className="size-5" />}
    </button>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-2">
        <a href="#top" className="flex min-h-12 items-center gap-2.5 rounded-xl font-display text-lg font-bold">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-white shadow-[0_8px_20px_-8px_var(--glow)]">
            <Droplet aria-hidden className="size-5" fill="currentColor" />
          </span>
          <span>
            Rakt<span className="text-primary-text">Setu</span>
          </span>
        </a>
        <nav aria-label="Main" className="ml-auto hidden lg:block">
          <ul className="flex items-center">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="btn btn-ghost px-3 font-medium">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center lg:ml-1">
          <ThemeToggle />
          <button
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-line lg:hidden">
          <ul className="container-x grid grid-cols-2 gap-2 py-3">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <a href={href} onClick={() => setOpen(false)} className="btn btn-secondary w-full justify-start">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <SosStrip />
    </header>
  );
}
