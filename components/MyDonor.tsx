"use client";

import { motion } from "framer-motion";
import { KeyRound, LogOut, Search, UserRound } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import useSWR from "swr";
import { changeAvailability } from "@/lib/availability";
import { api, ApiError, initials, setStored, STORAGE, timeAgo, useNow, useStored } from "@/lib/client";
import { phonePinSchema } from "@/lib/schemas";
import type { Donor } from "@/lib/types";
import { useForm } from "@/lib/useForm";
import { useToast } from "./Toast";
import { BloodBadge, Field, inputProps, Spinner, Switch } from "./ui";

export type SavedDonor = { id: string; token: string };

/** Profile card with the big availability switch. Shared by both panels below. */
function ProfileCard({
  donor,
  busy,
  onToggle,
  footer,
}: {
  donor: Donor;
  busy: boolean;
  onToggle: (next: boolean) => void;
  footer?: ReactNode;
}) {
  const now = useNow();
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-rose-400 font-display font-bold text-white"
        >
          {initials(donor.full_name)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display font-semibold">{donor.full_name}</p>
          <p className="truncate text-sm text-muted">
            {donor.locality}, {donor.city}
          </p>
        </div>
        <BloodBadge group={donor.blood_group} size="sm" />
      </div>
      <div className="sm:ml-auto">
        <Switch
          size="lg"
          tone="ok"
          checked={donor.is_available}
          disabled={busy}
          onChange={onToggle}
          label={donor.is_available ? "Available to donate" : "Not available right now"}
          description={now ? `Last updated ${timeAgo(donor.updated_at, now)}` : " "}
        />
        {footer}
      </div>
    </div>
  );
}

/** Shown above the directory when this device registered a donor (recognised by the saved manage token). */
export function MyDonorPanel() {
  const saved = useStored<SavedDonor>(STORAGE.myDonor);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { data, error, mutate } = useSWR(
    saved ? ["my-donor", saved.id, saved.token] : null,
    () =>
      api<{ donor: Donor }>("/api/donors/me", { json: saved }).catch((err) => {
        // The saved profile no longer exists (e.g. demo data was reset): forget it instead of retrying.
        if (err instanceof ApiError && err.status === 404) setStored(STORAGE.myDonor, null);
        throw err;
      }),
    { refreshInterval: 0, shouldRetryOnError: false },
  );

  if (!saved) return null;

  const forget = () => {
    setStored(STORAGE.myDonor, null);
    toast("This device no longer remembers your donor profile.", "info");
  };

  async function toggle(next: boolean) {
    if (!data || !saved) return;
    const before = data.donor;
    mutate({ donor: { ...before, is_available: next } }, { revalidate: false });
    setBusy(true);
    try {
      const donor = await changeAvailability(before, next, { token: saved.token });
      mutate({ donor }, { revalidate: false });
      toast(next ? "You’re marked Available. Thank you!" : "You’re marked Not available.");
    } catch (err) {
      mutate({ donor: before }, { revalidate: false });
      toast(err instanceof Error ? err.message : "Couldn’t update availability.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.section
      aria-label="My donor profile"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-strong mb-5 border-l-4 border-l-primary p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="eyebrow">
          <UserRound aria-hidden className="size-3.5" /> My donor profile
        </p>
        <button type="button" onClick={forget} className="btn btn-ghost min-h-10 px-2.5 text-xs text-muted">
          <LogOut aria-hidden className="size-3.5" /> Forget this device
        </button>
      </div>
      {data ? (
        <ProfileCard donor={data.donor} busy={busy} onToggle={toggle} />
      ) : error ? (
        <p className="text-sm text-muted">Couldn’t load your profile: {error.message}</p>
      ) : (
        <div className="flex items-center gap-3" aria-busy="true">
          <div className="skeleton size-12 rounded-full" />
          <div className="skeleton h-4 w-40" />
        </div>
      )}
    </motion.section>
  );
}

/** Phone + PIN lookup so a donor can toggle availability from any device. */
export function ManageLookup() {
  const toast = useToast();
  const form = useForm(phonePinSchema, { phone: "", pin: "" }, "lookup");
  const [found, setFound] = useState<{ donor: Donor; phone: string; pin: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  async function lookup(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!form.validate()) return;
    form.setSubmitting(true);
    try {
      const { donor } = await api<{ donor: Donor }>("/api/donors/lookup", { json: form.values });
      setFound({ donor, phone: donor.phone, pin: form.values.pin });
      toast(`Welcome back, ${donor.full_name.split(" ")[0]}!`);
    } catch (err) {
      if (!form.showServerErrors(err)) setFormError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      form.setSubmitting(false);
    }
  }

  async function toggle(next: boolean) {
    if (!found) return;
    const before = found.donor;
    setFound({ ...found, donor: { ...before, is_available: next } });
    setBusy(true);
    try {
      const donor = await changeAvailability(before, next, { phone: found.phone, pin: found.pin });
      setFound((f) => f && { ...f, donor });
      toast(next ? "You’re marked Available. Thank you!" : "You’re marked Not available.");
    } catch (err) {
      setFound((f) => f && { ...f, donor: before });
      toast(err instanceof Error ? err.message : "Couldn’t update availability.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass p-5 sm:p-6">
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
        <KeyRound aria-hidden className="size-5 text-primary-text" /> Manage my availability
      </h3>
      <p className="mt-1 text-sm text-muted">Already registered? Use your phone number and PIN from any device.</p>

      {found ? (
        <div className="mt-5">
          <ProfileCard
            donor={found.donor}
            busy={busy}
            onToggle={toggle}
            footer={
              <button
                type="button"
                className="btn btn-ghost mt-1 min-h-10 px-2 text-xs text-muted"
                onClick={() => {
                  setFound(null);
                  form.reset();
                }}
              >
                Not you? Look up another donor
              </button>
            }
          />
        </div>
      ) : (
        <form onSubmit={lookup} noValidate className="mt-5 grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field id="lookup-phone" label="Mobile number" error={form.errors.phone}>
            <input
              {...inputProps("lookup-phone", "phone", form.errors.phone)}
              {...form.bind("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="98765 43210"
              className="input"
            />
          </Field>
          <Field id="lookup-pin" label="PIN" error={form.errors.pin}>
            <input
              {...inputProps("lookup-pin", "pin", form.errors.pin)}
              {...form.bind("pin")}
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoComplete="current-password"
              placeholder="••••"
              className="input tracking-[0.3em]"
            />
          </Field>
          {formError && (
            <p role="alert" className="field-error sm:col-span-2">
              {formError}
            </p>
          )}
          <button type="submit" className="btn btn-secondary sm:col-span-2" disabled={form.submitting}>
            {form.submitting ? <Spinner /> : <Search aria-hidden className="size-4" />}
            {form.submitting ? "Finding your profile…" : "Find my profile"}
          </button>
          <p className="text-xs text-muted sm:col-span-2">
            Demo: try phone <strong>9000000001</strong> with PIN <strong>1234</strong>.
          </p>
        </form>
      )}
    </div>
  );
}
