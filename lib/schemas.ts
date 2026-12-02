// Zod schemas shared by API routes (server) and forms (client).
import { z } from "zod";
import { BLOOD_GROUPS } from "./compatibility";
import { CITIES, URGENCIES } from "./constants";

/** Accepts "+91 98765 43210", "098765-43210", "9876543210" -> "9876543210" */
export function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

const text = (label: string, max = 60) =>
  z
    .string({ error: `Enter ${label}` })
    .trim()
    .min(2, `Enter ${label}`)
    .max(max, `Keep it under ${max} characters`);

export const phoneSchema = z
  .string({ error: "Enter a mobile number" })
  .regex(/^[\d\s()+-]*$/, "Use digits only")
  .transform(normalizePhone)
  .pipe(
    z
      .string()
      .min(1, "Enter a mobile number")
      .length(10, "Enter all 10 digits of the mobile number")
      .regex(/^[6-9]/, "Indian mobile numbers start with 6, 7, 8 or 9"),
  );

/** Letters, spaces and . ' - only, starting with a letter (any script). */
const personName = (label: string) =>
  text(label).regex(/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u, "Use letters only (spaces and . ' - are fine)");
const place = (label: string, max?: number) =>
  text(label, max).regex(/\p{L}/u, `Enter ${label}, not just numbers`);
/** Blank -> undefined so a cleared number field says "Enter ..." instead of coercing "" to 0. */
const blankToUndefined = (v: unknown) => (typeof v === "string" && !v.trim() ? undefined : v);

export const pinSchema = z
  .string({ error: "Enter your 4-digit PIN" })
  .regex(/^\d{4}$/, "PIN must be exactly 4 digits");

export const bloodGroupSchema = z.enum(BLOOD_GROUPS, { error: "Choose a blood group" });
export const citySchema = z.enum(CITIES, { error: "Choose a city" });
const tokenSchema = z.string({ error: "Missing manage token" }).min(10).max(200);

/** A real calendar date in YYYY-MM-DD; rejects 2024-02-31, which Date.parse would roll over. */
const isCalendarDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

export const donorRegisterSchema = z.object({
  full_name: personName("your full name"),
  phone: phoneSchema,
  blood_group: bloodGroupSchema,
  city: citySchema,
  locality: place("your locality"),
  age: z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: "Enter your age" })
      .int("Enter your age in whole years")
      .min(18, "Donors must be 18-65 years old")
      .max(65, "Donors must be 18-65 years old"),
  ),
  last_donated_on: z
    .string()
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || isCalendarDate(v), "Pick a valid date")
    // +14h slack (the furthest-ahead timezone) so the user's local "today" passes everywhere, but tomorrow does not.
    .refine((v) => v === null || !isCalendarDate(v) || Date.parse(v) <= Date.now() + 14 * 3_600_000, "Pick a date that is not in the future"),
  pin: pinSchema,
  consent: z.literal(true, { error: "Please agree so people searching can contact you" }),
}).refine(
  // A donation date from before the donor turned 18 is a typo (e.g. 1900).
  (d) => !d.last_donated_on || Date.parse(d.last_donated_on) >= Date.now() - (d.age - 18 + 1) * 365.25 * 86_400_000,
  { error: "That date is before you turned 18; check the year", path: ["last_donated_on"] },
);

export const requestSchema = z.object({
  patient_name: personName("the patient's name"),
  blood_group: bloodGroupSchema,
  units: z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: "Enter units needed" })
      .int("Units must be a whole number")
      .min(1, "At least 1 unit")
      .max(20, "At most 20 units"),
  ),
  hospital: place("the hospital name", 100),
  city: citySchema,
  locality: place("the locality"),
  contact_name: personName("the contact person's name"),
  contact_phone: phoneSchema,
  urgency: z.enum(URGENCIES, { error: "Choose how urgent it is" }),
  needed_by: z
    .string({ error: "Pick when blood is needed" })
    .refine((s) => !Number.isNaN(Date.parse(s)), "Pick a valid date and time")
    .refine((s) => Date.parse(s) > Date.now() - 3_600_000, "Needed-by time must be in the future")
    .transform((s) => new Date(s).toISOString()),
  notes: z
    .string()
    .trim()
    .max(300, "Keep notes under 300 characters")
    .nullish()
    .transform((v) => v || null),
});

export const phonePinSchema = z.object({ phone: phoneSchema, pin: pinSchema });
export const tokenLookupSchema = z.object({ id: z.uuid("Invalid donor id"), token: tokenSchema });

export const availabilitySchema = z
  .object({
    is_available: z.boolean({ error: "is_available must be true or false" }),
    token: tokenSchema.optional(),
    phone: phoneSchema.optional(),
    pin: pinSchema.optional(),
  })
  .refine((v) => v.token || (v.phone && v.pin), {
    error: "Provide your manage token, or your phone number and PIN",
    path: ["token"],
  });

export const fulfillSchema = z.object({ token: tokenSchema });

const flag = z.enum(["true", "false"]).optional();
export const donorQuerySchema = z.object({
  bloodGroup: bloodGroupSchema.optional(),
  city: citySchema.optional(),
  locality: z.string().trim().max(60).optional(),
  available: flag,
  compatible: flag,
});
export const requestQuerySchema = z.object({
  status: z.enum(["open", "fulfilled"]).optional(),
  bloodGroup: bloodGroupSchema.optional(),
  city: citySchema.optional(),
});
export const servicesQuerySchema = z.object({ city: citySchema.optional() });

/** First error message per field, for inline form errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    out[key] ??= issue.message;
  }
  return out;
}
