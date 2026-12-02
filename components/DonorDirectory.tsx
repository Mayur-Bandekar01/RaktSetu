"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Clock, Copy, MapPin, MessageCircle, Phone, RotateCcw, Search, SearchX, TriangleExclamationPoint } from "lucide-react";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import useSWR from "swr";
import { BLOOD_GROUPS, donorsFor } from "@/lib/compatibility";
import {
  copyText,
  daysSince,
  initials,
  prettyPhone,
  telHref,
  useNow,
  waHref,
} from "@/lib/client";
import { CITIES, type City } from "@/lib/constants";
import type { Donor } from "@/lib/types";
import { DEFAULT_FILTERS, useAppState, type Filters } from "./AppState";
import { MyDonorPanel } from "./MyDonor";
import { useToast } from "./Toast";
import { BloodBadge, DemoTag, EmptyState, Field, SectionHeading, Switch } from "./ui";

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

function sortDonors(list: Donor[], sort: Filters["sort"], pinnedId: string | null) {
  return [...list].sort(
    (a, b) =>
      Number(b.id === pinnedId) - Number(a.id === pinnedId) ||
      (sort === "available" ? Number(b.is_available) - Number(a.is_available) : 0) ||
      Date.parse(b.updated_at) - Date.parse(a.updated_at),
  );
}

export const DEMO_CONTACT_MESSAGE = "Sample data – demo contact. Real donors and requests are dialled directly.";

export function DonorDirectory() {
  const { filters, setFilters, highlightId } = useAppState();
  const locality = useDebounced(filters.locality.trim(), 250);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  const params = new URLSearchParams();
  if (filters.bloodGroup) params.set("bloodGroup", filters.bloodGroup);
  if (filters.city) params.set("city", filters.city);
  if (locality) params.set("locality", locality);
  if (filters.available) params.set("available", "true");
  if (filters.bloodGroup && filters.compatible) params.set("compatible", "true");

  const { data, error, mutate } = useSWR<{ donors: Donor[] }>(`/api/donors?${params}`);
  const donors = useMemo(
    () => sortDonors(data?.donors ?? [], filters.sort, highlightId),
    [data, filters.sort, highlightId],
  );
  const dirty = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const clear = () => setFilters(DEFAULT_FILTERS);

  const countText = !data
    ? "Loading donors…"
    : `${donors.length} donor${donors.length === 1 ? "" : "s"} found` +
      (filters.bloodGroup ? ` for ${filters.bloodGroup}${filters.compatible ? " (incl. compatible)" : ""}` : "") +
      (filters.city ? ` in ${filters.city}` : "") +
      (filters.available ? ", available now" : "");

  return (
    <section id="donors" aria-labelledby="donors-title" className="container-x py-14 sm:py-20">
      <SectionHeading id="donors-title" eyebrow="Donor directory" title="Find a blood donor near you">
        Pick the blood group you need. Results update instantly as you filter.
      </SectionHeading>

      <MyDonorPanel />

      <div className="glass p-4 sm:p-5">
        <fieldset>
          <legend className="label">Blood group needed</legend>
          <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
            {BLOOD_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                className="chip sm:min-w-16"
                aria-pressed={filters.bloodGroup === g}
                onClick={() => set("bloodGroup", filters.bloodGroup === g ? null : g)}
              >
                {g}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr]">
          <Field id="filter-city" label="City">
            <select
              id="filter-city"
              className="input"
              value={filters.city}
              onChange={(e) => set("city", e.target.value as City | "")}
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field id="filter-locality" label="Locality">
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
              <input
                id="filter-locality"
                type="search"
                className="input pl-10"
                placeholder="e.g. Tilakwadi, Kothrud"
                autoComplete="off"
                value={filters.locality}
                onChange={(e) => set("locality", e.target.value)}
              />
            </div>
          </Field>
          <Field id="filter-sort" label="Sort by" className="sm:col-span-2 lg:col-span-1">
            <select
              id="filter-sort"
              className="input"
              value={filters.sort}
              onChange={(e) => set("sort", e.target.value as Filters["sort"])}
            >
              <option value="available">Available first</option>
              <option value="recent">Recently updated</option>
            </select>
          </Field>
        </div>

        <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
          <Switch checked={filters.available} onChange={(v) => set("available", v)} label="Available now only" />
          <Switch
            checked={filters.compatible && !!filters.bloodGroup}
            disabled={!filters.bloodGroup}
            onChange={(v) => set("compatible", v)}
            label="Include compatible donors"
            description={
              filters.bloodGroup
                ? `${filters.bloodGroup} can receive from ${donorsFor(filters.bloodGroup).join(", ")}`
                : "Pick a blood group first"
            }
          />
          <button type="button" onClick={clear} disabled={!dirty} className="btn btn-ghost self-start sm:ml-auto">
            <RotateCcw aria-hidden className="size-4" /> Clear all filters
          </button>
        </div>
      </div>

      <p aria-live="polite" className="mt-6 mb-3 text-sm font-medium text-muted">
        {countText}
      </p>

      {error && !data ? (
        <EmptyState icon={<TriangleExclamationPoint aria-hidden />} title="Couldn’t load donors">
          <p>{error.message}</p>
          <button type="button" className="btn btn-secondary mt-4" onClick={() => mutate()}>
            Try again
          </button>
        </EmptyState>
      ) : !data ? (
        <ul aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="glass p-4">
              <div className="flex items-center gap-3">
                <div className="skeleton size-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-3 w-1/2" />
                </div>
                <div className="skeleton h-11 w-12 rounded-xl" />
              </div>
              <div className="skeleton mt-4 h-3 w-1/3" />
              <div className="skeleton mt-5 h-12 w-full rounded-xl" />
            </li>
          ))}
        </ul>
      ) : donors.length === 0 ? (
        <EmptyState icon={<SearchX aria-hidden />} title="No donors match these filters">
          <p>
            Try a nearby locality, turn on “Include compatible donors”, or post an urgent request so donors can find
            you.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn btn-secondary" onClick={clear}>
              Clear all filters
            </button>
            <a href="#requests" className="btn btn-primary">
              Post a request
            </a>
          </div>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {donors.map((d, i) => (
              <DonorCard
                key={d.id}
                donor={d}
                index={i}
                highlighted={d.id === highlightId}
                compatibleMatch={!!filters.bloodGroup && d.blood_group !== filters.bloodGroup}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}

function DonorCard({
  donor,
  index,
  highlighted,
  compatibleMatch,
}: {
  donor: Donor;
  index: number;
  highlighted: boolean;
  compatibleMatch: boolean;
}) {
  const toast = useToast();
  const now = useNow();
  const [copied, setCopied] = useState(false);
  const days = donor.last_donated_on && now ? daysSince(donor.last_donated_on, now) : null;
  const firstName = donor.full_name.split(" ")[0];

  const guardDemo = (e: MouseEvent) => {
    if (!donor.is_demo) return;
    e.preventDefault();
    toast(DEMO_CONTACT_MESSAGE, "info");
  };

  async function copy() {
    const text = `${donor.full_name} (${donor.blood_group} blood donor)\nPhone: ${prettyPhone(donor.phone)}\nArea: ${donor.locality}, ${donor.city}`;
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast("Copied! Donor contact is on your clipboard.");
    } else toast("Couldn’t copy. Please copy the number manually.", "error");
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.3, delay: Math.min(index, 9) * 0.035 } }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      whileHover={{ y: -3 }}
      className={`glass flex flex-col p-4 ${highlighted ? "animate-highlight ring-2 ring-primary" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`grid size-11 shrink-0 place-items-center rounded-full font-display font-bold text-white ${
            donor.is_available ? "bg-gradient-to-br from-primary to-rose-400" : "bg-switch-off"
          }`}
        >
          {initials(donor.full_name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display font-semibold">{donor.full_name}</h3>
          <p className="flex items-center gap-1 text-sm text-muted">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">
              {donor.locality}, {donor.city}
            </span>
          </p>
        </div>
        <BloodBadge group={donor.blood_group} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`pill ${donor.is_available ? "bg-ok-soft text-ok" : "bg-line-strong/40 text-muted"}`}>
          <span aria-hidden className={`size-1.5 rounded-full ${donor.is_available ? "bg-ok" : "bg-muted"}`} />
          {donor.is_available ? "Available" : "Unavailable"}
        </span>
        {compatibleMatch && <span className="pill bg-primary-soft text-primary-text">Compatible</span>}
        {highlighted && <span className="pill bg-primary text-white">New</span>}
        {donor.is_demo && <DemoTag />}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
        <Clock aria-hidden className="size-3.5 shrink-0" />
        {days === null
          ? "No donation recorded yet"
          : days <= 0
            ? "Donated today"
            : `Last donated ${days} day${days === 1 ? "" : "s"} ago`}
      </p>

      <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2">
        <a href={telHref(donor.phone)} onClick={guardDemo} className="btn btn-primary px-2" aria-label={`Call ${donor.full_name}`}>
          <Phone aria-hidden className="size-4" /> Call
        </a>
        <a
          href={waHref(donor.phone, `Hi ${firstName}, I found you on RaktSetu. We urgently need ${donor.blood_group} blood near ${donor.locality}, ${donor.city}. Can you help?`)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={guardDemo}
          className="btn btn-secondary px-2"
          aria-label={`Message ${donor.full_name} on WhatsApp`}
        >
          <MessageCircle aria-hidden className="size-4" /> WhatsApp
        </a>
        <button
          type="button"
          onClick={copy}
          className="btn btn-secondary btn-icon"
          aria-label={`Copy contact details of ${donor.full_name}`}
          title="Copy contact"
        >
          {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
        </button>
      </div>
    </motion.li>
  );
}
