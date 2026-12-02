"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CircleCheck,
  Clock,
  Copy,
  Check,
  HeartPulse,
  Hospital,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";
import { useState, type FormEvent, type MouseEvent } from "react";
import useSWR, { mutate } from "swr";
import { BLOOD_GROUPS, type BloodGroup } from "@/lib/compatibility";
import {
  api,
  copyText,
  countdown,
  formatDateTime,
  prettyPhone,
  readStored,
  setStored,
  STORAGE,
  telHref,
  timeAgo,
  useNow,
  useStored,
  waHref,
} from "@/lib/client";
import { CITIES, LOCALITIES, URGENCIES, type City, type Urgency } from "@/lib/constants";
import { requestSchema } from "@/lib/schemas";
import type { BloodRequest } from "@/lib/types";
import { useForm } from "@/lib/useForm";
import { DEFAULT_FILTERS, scrollToId, useAppState } from "./AppState";
import { DEMO_CONTACT_MESSAGE } from "./DonorDirectory";
import { useToast } from "./Toast";
import { BloodBadge, DemoTag, EmptyState, Field, inputProps, PhoneInput, SectionHeading, Spinner } from "./ui";

type MyRequests = Record<string, string>; // request id -> manage token

const URGENCY_RANK: Record<Urgency, number> = { critical: 0, high: 1, moderate: 2 };
const URGENCY_STYLE: Record<Urgency, { label: string; cls: string }> = {
  critical: { label: "Critical", cls: "bg-primary text-white" },
  high: { label: "High", cls: "bg-warn-soft text-warn" },
  moderate: { label: "Moderate", cls: "bg-info-soft text-info" },
};
const NEEDED_WITHIN = [
  ["2", "Within 2 hours"],
  ["6", "Within 6 hours"],
  ["12", "Within 12 hours"],
  ["24", "Within 24 hours"],
  ["48", "Within 2 days"],
] as const;

const isRequestList = (key: unknown) => typeof key === "string" && key.startsWith("/api/requests?");
const refreshRequestLists = () => Promise.all([mutate(isRequestList), mutate("/api/stats")]);

export const requestText = (r: BloodRequest) =>
  [
    `URGENT: ${r.blood_group} blood needed (${r.units} unit${r.units > 1 ? "s" : ""}) - ${URGENCY_STYLE[r.urgency].label}`,
    `Patient: ${r.patient_name}`,
    `Hospital: ${r.hospital}, ${r.locality}, ${r.city}`,
    `Needed by: ${formatDateTime(r.needed_by)}`,
    `Contact: ${r.contact_name}, ${prettyPhone(r.contact_phone)}`,
    r.notes ? `Notes: ${r.notes}` : null,
    "Shared via RaktSetu",
  ]
    .filter(Boolean)
    .join("\n");

// ---------------------------------------------------------------- board
export function RequestBoard() {
  const { requestFormOpen, setRequestFormOpen } = useAppState();
  const [status, setStatus] = useState<"open" | "fulfilled">("open");
  const [group, setGroup] = useState<BloodGroup | "">("");
  const [city, setCity] = useState<City | "">("");
  const [newId, setNewId] = useState<string | null>(null);

  const params = new URLSearchParams({ status });
  if (group) params.set("bloodGroup", group);
  if (city) params.set("city", city);
  const { data, error, isLoading, mutate: reload } = useSWR<{ requests: BloodRequest[] }>(`/api/requests?${params}`);

  const requests =
    status === "open" && data
      ? [...data.requests].sort(
          (a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || Date.parse(a.needed_by) - Date.parse(b.needed_by),
        )
      : (data?.requests ?? []);

  const tabs = [
    ["open", "Open"],
    ["fulfilled", "Fulfilled"],
  ] as const;

  return (
    <section id="requests" aria-labelledby="requests-title" className="container-x py-14 sm:py-20">
      <SectionHeading
        id="requests-title"
        eyebrow={
          <>
            <HeartPulse aria-hidden className="size-3.5" /> Urgent request board
          </>
        }
        title="Someone nearby needs blood"
        action={
          <button
            type="button"
            className="btn btn-primary"
            aria-expanded={requestFormOpen}
            aria-controls="request-form"
            onClick={() => setRequestFormOpen(!requestFormOpen)}
          >
            {requestFormOpen ? <X aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
            {requestFormOpen ? "Close form" : "Post a request"}
          </button>
        }
      >
        Most urgent first. Copy the details, share on WhatsApp, or jump straight to matching donors.
      </SectionHeading>

      <AnimatePresence initial={false}>
        {requestFormOpen && (
          <motion.div
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <RequestForm
              onPosted={(id) => {
                setStatus("open");
                setGroup("");
                setCity("");
                setNewId(id);
                setTimeout(() => setNewId(null), 12_000);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div role="tablist" aria-label="Request status" className="inline-flex rounded-xl border border-line-strong bg-elev p-1">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`tab-${value}`}
              aria-selected={status === value}
              aria-controls="request-list"
              onClick={() => setStatus(value)}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors ${
                status === value ? "bg-primary text-white" : "text-muted hover:text-fg"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <div>
            <label htmlFor="req-filter-group" className="label">
              Blood group
            </label>
            <select
              id="req-filter-group"
              value={group}
              onChange={(e) => setGroup(e.target.value as BloodGroup | "")}
              className="input sm:w-36"
            >
              <option value="">All groups</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="req-filter-city" className="label">
              City
            </label>
            <select
              id="req-filter-city"
              value={city}
              onChange={(e) => setCity(e.target.value as City | "")}
              className="input sm:w-40"
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div id="request-list" role="tabpanel" aria-labelledby={`tab-${status}`}>
        <p className="sr-only" aria-live="polite">
          {data ? `${requests.length} ${status} request${requests.length === 1 ? "" : "s"}` : ""}
        </p>
        {error && !data ? (
          <EmptyState icon={<HeartPulse aria-hidden className="size-6" />} title="Couldn’t load requests">
            {error.message}{" "}
            <button type="button" className="font-semibold text-primary-text underline" onClick={() => reload()}>
              Try again
            </button>
          </EmptyState>
        ) : isLoading && !data ? (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-busy="true" aria-label="Loading requests">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="skeleton h-72" />
            ))}
          </ul>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<CircleCheck aria-hidden className="size-6" />}
            title={status === "open" ? "No open requests here" : "No fulfilled requests yet"}
          >
            {status === "open"
              ? "Good news. Need blood? Post a request and nearby donors can respond."
              : "Requests marked fulfilled by their posters will show up here."}
          </EmptyState>
        ) : (
          <ul key={status} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {requests.map((r, i) => (
                <RequestCard key={r.id} request={r} index={i} highlighted={r.id === newId} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- card
function RequestCard({ request: r, index, highlighted }: { request: BloodRequest; index: number; highlighted: boolean }) {
  const toast = useToast();
  const now = useNow();
  const { setFilters } = useAppState();
  const mine = useStored<MyRequests>(STORAGE.myRequests);
  const token = mine?.[r.id];
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = r.status === "open";
  const due = now ? countdown(r.needed_by, now) : null;
  const text = requestText(r);

  const guardDemo = (e: MouseEvent) => {
    if (!r.is_demo) return;
    e.preventDefault();
    toast(DEMO_CONTACT_MESSAGE, "info");
  };

  async function copy() {
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast("Request details copied. Paste them into any chat.");
    } else toast("Couldn’t copy. Please select the text and copy it manually.", "error");
  }

  function findMatching() {
    setFilters({ ...DEFAULT_FILTERS, bloodGroup: r.blood_group, city: r.city, compatible: true, available: true });
    scrollToId("donors");
    toast(`Showing available donors in ${r.city} who can give to ${r.blood_group}.`, "info");
  }

  async function fulfil() {
    if (!token) return;
    setBusy(true);
    try {
      await api(`/api/requests/${r.id}/fulfill`, { method: "PATCH", json: { token } });
      await refreshRequestLists();
      toast("Marked as fulfilled. Thank you for updating the community!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn’t update the request.", "error");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.3, delay: Math.min(index, 9) * 0.04 } }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      className={`glass flex flex-col p-4 sm:p-5 ${
        open && r.urgency === "critical" ? "animate-critical border-primary/40" : ""
      } ${highlighted ? "animate-highlight ring-2 ring-primary" : ""}`}
    >
      <div className="flex items-start gap-3">
        <BloodBadge group={r.blood_group} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {open ? (
              <span className={`pill ${URGENCY_STYLE[r.urgency].cls}`}>
                {r.urgency === "critical" && (
                  <span aria-hidden className="relative flex size-2">
                    <span className="animate-ping-soft absolute inset-0 rounded-full bg-white" />
                    <span className="relative size-2 rounded-full bg-white" />
                  </span>
                )}
                {URGENCY_STYLE[r.urgency].label}
              </span>
            ) : (
              <span className="pill bg-ok-soft text-ok">
                <CircleCheck aria-hidden className="size-3.5" /> Fulfilled
              </span>
            )}
            {highlighted && <span className="pill bg-primary text-white">New</span>}
            {r.is_demo && <DemoTag />}
          </div>
          <h3 className="mt-1.5 font-display font-semibold">
            {r.units} unit{r.units > 1 ? "s" : ""} for {r.patient_name}
          </h3>
        </div>
      </div>

      <dl className="mt-3 grid gap-1.5 text-sm">
        <div className="flex items-start gap-2">
          <dt className="sr-only">Hospital</dt>
          <Hospital aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <dd className="min-w-0">{r.hospital}</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">Area</dt>
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <dd>
            {r.locality}, {r.city}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">Contact</dt>
          <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <dd>
            {r.contact_name} · <span className="font-medium tabular-nums">{prettyPhone(r.contact_phone)}</span>
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">Timing</dt>
          <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <dd className="flex flex-wrap gap-x-2">
            {now ? <span className="text-muted">Posted {timeAgo(r.created_at, now)}</span> : null}
            {open && due ? (
              <span className={`font-semibold ${due.overdue || due.soon ? "text-primary-text" : "text-fg"}`}>{due.label}</span>
            ) : r.fulfilled_at && now ? (
              <span className="text-ok">Fulfilled {timeAgo(r.fulfilled_at, now)}</span>
            ) : null}
          </dd>
        </div>
      </dl>
      {r.notes && <p className="mt-3 rounded-lg bg-elev px-3 py-2 text-sm text-muted">{r.notes}</p>}

      {open && (
        <div className="mt-auto grid gap-2 pt-4">
          <button type="button" onClick={findMatching} className="btn btn-primary">
            <Search aria-hidden className="size-4" /> Find matching donors
          </button>
          <div className="grid grid-cols-3 gap-2">
            <a href={telHref(r.contact_phone)} onClick={guardDemo} className="btn btn-secondary px-2" aria-label={`Call ${r.contact_name}`}>
              <Phone aria-hidden className="size-4" /> Call
            </a>
            <a
              href={waHref(null, text)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary px-2"
              aria-label="Share this request on WhatsApp"
            >
              <MessageCircle aria-hidden className="size-4" /> Share
            </a>
            <button type="button" onClick={copy} className="btn btn-secondary px-2" aria-label="Copy request details">
              {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {token &&
            (confirming ? (
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Confirm marking as fulfilled">
                <button type="button" onClick={fulfil} disabled={busy} className="btn bg-ok text-white hover:opacity-90">
                  {busy ? <Spinner /> : <CircleCheck aria-hidden className="size-4" />} Yes, fulfilled
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="btn btn-ghost">
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="btn btn-ghost text-ok">
                <CircleCheck aria-hidden className="size-4" /> Mark as fulfilled
              </button>
            ))}
        </div>
      )}
    </motion.li>
  );
}

// ---------------------------------------------------------------- form
const INITIAL = {
  patient_name: "",
  blood_group: "",
  units: "1",
  hospital: "",
  city: "",
  locality: "",
  contact_name: "",
  contact_phone: "",
  urgency: "high",
  needed_by: "6", // hours from now; converted to an ISO time on submit
  notes: "",
};

function RequestForm({ onPosted }: { onPosted: (id: string) => void }) {
  const form = useForm(requestSchema, INITIAL, "req");
  const { values, errors, bind } = form;
  const { setRequestFormOpen } = useAppState();
  const toast = useToast();
  const p = (key: keyof typeof INITIAL, hint?: boolean) => ({
    ...inputProps(`req-${key}`, key, errors[key], hint),
    // needed_by holds "hours from now" until submit converts it, so the schema can only check it then.
    onBlur: key === "needed_by" ? undefined : () => form.check(key),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = { ...values, needed_by: new Date(Date.now() + Number(values.needed_by) * 3_600_000).toISOString() };
    if (!form.validate(payload)) return;
    form.setSubmitting(true);
    try {
      const { request, manageToken } = await api<{ request: BloodRequest; manageToken: string }>("/api/requests", {
        json: payload,
      });
      setStored(STORAGE.myRequests, { ...readStored<MyRequests>(STORAGE.myRequests), [request.id]: manageToken });
      await refreshRequestLists();
      onPosted(request.id);
      form.reset();
      setRequestFormOpen(false);
      toast("Request posted. Share it on WhatsApp to reach more donors.");
    } catch (err) {
      form.showServerErrors(err);
      toast(err instanceof Error ? err.message : "Couldn’t post the request.", "error");
    } finally {
      form.setSubmitting(false);
    }
  }

  return (
    <form id="request-form" onSubmit={onSubmit} noValidate className="glass-strong mb-8 grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold sm:col-span-2 lg:col-span-3">
        <Send aria-hidden className="size-5 text-primary-text" /> Post an urgent blood request
      </h3>
      <Field id="req-blood_group" label="Blood group needed" error={errors.blood_group}>
        <select {...p("blood_group")} {...bind("blood_group")} className="input">
          <option value="">Select…</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </Field>
      <Field id="req-units" label="Units needed" error={errors.units}>
        <input {...p("units")} {...bind("units")} type="number" inputMode="numeric" min={1} max={20} className="input" />
      </Field>
      <Field id="req-urgency" label="Urgency" error={errors.urgency}>
        <select {...p("urgency")} {...bind("urgency")} className="input">
          {URGENCIES.map((u) => (
            <option key={u} value={u}>
              {URGENCY_STYLE[u].label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="req-patient_name" label="Patient name" error={errors.patient_name}>
        <input {...p("patient_name")} {...bind("patient_name")} className="input" placeholder="e.g. Mrs. Sunita R." />
      </Field>
      <Field id="req-hospital" label="Hospital" error={errors.hospital}>
        <input {...p("hospital")} {...bind("hospital")} className="input" placeholder="Hospital name" />
      </Field>
      <Field id="req-needed_by" label="Needed" error={errors.needed_by}>
        <select {...p("needed_by")} {...bind("needed_by")} className="input">
          {NEEDED_WITHIN.map(([h, label]) => (
            <option key={h} value={h}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="req-city" label="City" error={errors.city}>
        <select {...p("city")} {...bind("city")} className="input">
          <option value="">Select…</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field id="req-locality" label="Locality / area" error={errors.locality}>
        <input {...p("locality")} {...bind("locality")} list="req-localities" className="input" placeholder="e.g. Camp" />
        <datalist id="req-localities">
          {(LOCALITIES[values.city as City] ?? []).map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </Field>
      <Field id="req-contact_name" label="Contact person" error={errors.contact_name}>
        <input {...p("contact_name")} {...bind("contact_name")} autoComplete="name" className="input" placeholder="Your name" />
      </Field>
      <Field id="req-contact_phone" label="Contact mobile" error={errors.contact_phone}>
        <PhoneInput {...p("contact_phone")} {...bind("contact_phone")} />
      </Field>
      <Field id="req-notes" label={<>Notes <span className="font-normal text-muted">(optional)</span></>} error={errors.notes} className="sm:col-span-2">
        <input {...p("notes")} {...bind("notes")} maxLength={300} className="input" placeholder="Ward, bed number, replacement donors needed…" />
      </Field>
      <p className="text-xs text-muted sm:col-span-2 lg:col-span-3">
        Your contact number is shown publicly so donors can reach you. Only this device can mark the request fulfilled.
      </p>
      <button type="submit" disabled={form.submitting} className="btn btn-primary sm:col-span-2 lg:col-span-3">
        {form.submitting ? <Spinner /> : <Send aria-hidden className="size-4" />}
        {form.submitting ? "Posting…" : "Post request"}
      </button>
    </form>
  );
}
