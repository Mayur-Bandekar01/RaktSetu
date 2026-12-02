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
  .transform(normalizePhone)
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"));

export const pinSchema = z
  .string({ error: "Enter your 4-digit PIN" })
  .regex(/^\d{4}$/, "PIN must be exactly 4 digits");

export const bloodGroupSchema = z.enum(BLOOD_GROUPS, { error: "Choose a blood group" });
export const citySchema = z.enum(CITIES, { error: "Choose a city" });
const tokenSchema = z.string({ error: "Missing manage token" }).min(10).max(200);

export const donorRegisterSchema = z.object({
  full_name: text("your full name"),
  phone: phoneSchema,
  blood_group: bloodGroupSchema,
  city: citySchema,
  locality: text("your locality"),
  age: z.coerce
    .number({ error: "Enter your age" })
    .int("Enter your age in whole years")
    .min(18, "Donors must be 18-65 years old")
    .max(65, "Donors must be 18-65 years old"),
  last_donated_on: z
    .string()
    .nullish()
    .transform((v) => v || null)
    .refine(
      // +1 day slack so "today" passes in every timezone
      (v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && Date.parse(v) <= Date.now() + 86_400_000),
      "Pick a date that is not in the future",
    ),
  pin: pinSchema,
  consent: z.literal(true, { error: "Please agree so people searching can contact you" }),
});

export const requestSchema = z.object({
  patient_name: text("the patient's name"),
  blood_group: bloodGroupSchema,
  units: z.coerce
    .number({ error: "Enter units needed" })
    .int("Units must be a whole number")
    .min(1, "At least 1 unit")
    .max(20, "At most 20 units"),
  hospital: text("the hospital name", 100),
  city: citySchema,
  locality: text("the locality"),
  contact_name: text("a contact person"),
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
