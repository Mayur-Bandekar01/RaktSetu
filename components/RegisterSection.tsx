"use client";

import { CalendarClock, HandHeart, UserPlus } from "lucide-react";
import type { FormEvent } from "react";
import { mutate } from "swr";
import { refreshDonorLists } from "@/lib/availability";
import { BLOOD_GROUPS } from "@/lib/compatibility";
import { api, formatDate, setStored, STORAGE, useNow } from "@/lib/client";
import { CITIES, DONATION_GAP_DAYS, LOCALITIES, type City } from "@/lib/constants";
import { donorRegisterSchema } from "@/lib/schemas";
import type { Donor } from "@/lib/types";
import { useForm } from "@/lib/useForm";
import { DEFAULT_FILTERS, scrollToId, useAppState } from "./AppState";
import { ManageLookup } from "./MyDonor";
import { useToast } from "./Toast";
import { Field, inputProps, SectionHeading, Spinner } from "./ui";

const INITIAL = {
  full_name: "",
  phone: "",
  blood_group: "",
  city: "",
  locality: "",
  age: "",
  last_donated_on: "",
  pin: "",
  consent: false,
};

const localDateString = (ms: number) => new Date(ms).toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

function RegisterForm() {
  const form = useForm(donorRegisterSchema, INITIAL, "reg");
  const { values, errors, bind } = form;
  const { setFilters, setHighlightId } = useAppState();
  const toast = useToast();
  const now = useNow();

  const lastMs = values.last_donated_on ? Date.parse(values.last_donated_on) : Number.NaN;
  const eligibleAt = lastMs + DONATION_GAP_DAYS * 86_400_000;
  const waiting = !!now && eligibleAt > now;
  const p = (key: keyof typeof INITIAL, hint?: boolean) => ({
    ...inputProps(`reg-${key}`, key, errors[key], hint),
    onBlur: () => form.check(key),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.validate()) return;
    form.setSubmitting(true);
    try {
      const { donor, manageToken } = await api<{ donor: Donor; manageToken: string }>("/api/donors", {
        json: values,
      });
      setStored(STORAGE.myDonor, { id: donor.id, token: manageToken });
      // Show the new donor at the top of an unfiltered directory, highlighted.
      setFilters(DEFAULT_FILTERS);
      setHighlightId(donor.id);
      mutate("/api/donors?", (d?: { donors: Donor[] }) => d && { donors: [donor, ...d.donors] }, { revalidate: false });
      refreshDonorLists();
      mutate("/api/stats");
      form.reset();
      toast(
        donor.is_available
          ? `Welcome, ${donor.full_name.split(" ")[0]}! You’re listed as an available ${donor.blood_group} donor.`
          : `Welcome, ${donor.full_name.split(" ")[0]}! You’re listed, marked Not available until you’re eligible again.`,
      );
      setTimeout(() => scrollToId("donors"), 200);
      setTimeout(() => setHighlightId(null), 12_000);
    } catch (err) {
      form.showServerErrors(err);
      toast(err instanceof Error ? err.message : "Registration failed.", "error");
    } finally {
      form.setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="glass grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold sm:col-span-2">
        <UserPlus aria-hidden className="size-5 text-primary-text" /> Register as a donor
      </h3>

      <Field id="reg-full_name" label="Full name" error={errors.full_name}>
        <input {...p("full_name")} {...bind("full_name")} autoComplete="name" className="input" placeholder="e.g. Priya Kulkarni" />
      </Field>
      <Field id="reg-phone" label="Mobile number" error={errors.phone}>
        <input
          {...p("phone")}
          {...bind("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          className="input"
          placeholder="98765 43210"
        />
      </Field>
      <Field id="reg-blood_group" label="Blood group" error={errors.blood_group}>
        <select {...p("blood_group")} {...bind("blood_group")} className="input">
          <option value="">Select…</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </Field>
      <Field id="reg-age" label="Age" error={errors.age}>
        <input {...p("age")} {...bind("age")} type="number" inputMode="numeric" min={18} max={65} className="input" placeholder="18-65" />
      </Field>
      <Field id="reg-city" label="City" error={errors.city}>
        <select {...p("city")} {...bind("city")} className="input">
          <option value="">Select…</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field id="reg-locality" label="Locality / area" error={errors.locality}>
        <input
          {...p("locality")}
          {...bind("locality")}
          list="reg-localities"
          autoComplete="address-level3"
          className="input"
          placeholder="e.g. Tilakwadi"
        />
        <datalist id="reg-localities">
          {(LOCALITIES[values.city as City] ?? []).map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </Field>
      <Field
        id="reg-last_donated_on"
        label={
          <>
            Last donation date <span className="font-normal text-muted">(optional)</span>
          </>
        }
        error={errors.last_donated_on}
        hint={
          waiting ? (
            <span className="flex items-start gap-1.5 font-medium text-warn">
              <CalendarClock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              Eligible to donate again on {formatDate(eligibleAt)}. General guidance; your blood bank decides.
            </span>
          ) : (
            "Leave empty if you have never donated."
          )
        }
      >
        <input
          {...p("last_donated_on", true)}
          {...bind("last_donated_on")}
          type="date"
          max={now ? localDateString(now) : undefined}
          className="input"
        />
      </Field>
      <Field id="reg-pin" label="Choose a 4-digit PIN" error={errors.pin} hint="Use it with your phone number to change availability later.">
        <input
          {...p("pin", true)}
          {...bind("pin")}
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoComplete="new-password"
          className="input tracking-[0.3em]"
          placeholder="••••"
        />
      </Field>

      <div className="sm:col-span-2">
        <label htmlFor="reg-consent" className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-line-strong bg-elev p-3 text-sm">
          <input
            {...p("consent")}
            type="checkbox"
            checked={values.consent}
            onChange={bind("consent").onChange}
            className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
          />
          <span>
            I agree to show my name, phone number and locality to people searching for blood donors on RaktSetu.
          </span>
        </label>
        {errors.consent && (
          <p id="reg-consent-error" className="field-error">
            {errors.consent}
          </p>
        )}
      </div>

      <button type="submit" disabled={form.submitting} className="btn btn-primary sm:col-span-2">
        {form.submitting ? <Spinner /> : <HandHeart aria-hidden className="size-4" />}
        {form.submitting ? "Saving…" : "Register as donor"}
      </button>
    </form>
  );
}

export function RegisterSection() {
  return (
    <section id="register" aria-labelledby="register-title" className="container-x py-14 sm:py-20">
      <SectionHeading id="register-title" eyebrow="Become a donor" title="One sign-up can save three lives">
        Join your neighbourhood network in under a minute. You control when you’re shown as available.
      </SectionHeading>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <RegisterForm />
        <div className="grid gap-6">
          <ManageLookup />
          <aside className="glass p-5 text-sm sm:p-6" aria-label="Who can donate">
            <h3 className="font-display text-base font-semibold">Who can donate? (general guidance)</h3>
            <ul className="mt-3 space-y-2 text-muted">
              <li>• Age 18-65 and in good health</li>
              <li>• About 90 days between whole-blood donations</li>
              <li>• Carry an ID and eat a light meal before donating</li>
            </ul>
            <p className="mt-3 text-xs text-muted">The blood bank always makes the final medical decision.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
