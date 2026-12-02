import "server-only";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import { fieldErrors } from "./schemas";

export const jsonError = (error: string, status: number, extra?: Record<string, unknown>) =>
  Response.json({ error, ...extra }, { status });

export const zodError = (err: z.ZodError) =>
  jsonError(err.issues[0]?.message ?? "Invalid input", 400, { fields: fieldErrors(err) });

export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S) {
  const entries = [...req.nextUrl.searchParams].filter(([, v]) => v !== "");
  return schema.safeParse(Object.fromEntries(entries));
}

export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.output<S> } | { ok: false; response: Response }> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { ok: false, response: jsonError("Request body must be valid JSON", 400) };
  }
  const result = schema.safeParse(body);
  return result.success ? { ok: true, data: result.data } : { ok: false, response: zodError(result.error) };
}

// shortcut: in-memory limits are per server instance; move to Redis/Upstash for multi-instance deploys.
const g = globalThis as typeof globalThis & {
  __raktsetuLimits?: { hits: Map<string, { n: number; reset: number }>; pinFails: Map<string, { n: number; until: number }> };
};
const { hits, pinFails } = (g.__raktsetuLimits ??= { hits: new Map(), pinFails: new Map() });
function allow(key: string, max = 20, windowMs = 60_000) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  return ++entry.n <= max;
}

const clientIp = (req: NextRequest) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";

/** Wraps a route handler: optional rate limit (20/min per IP per route) + JSON 500s. */
export function route<C>(
  handler: (req: NextRequest, ctx: C) => Promise<Response>,
  { limit = false }: { limit?: boolean } = {},
) {
  return async (req: NextRequest, ctx: C) => {
    if (limit && !allow(`${clientIp(req)} ${req.method} ${req.nextUrl.pathname}`))
      return jsonError("Too many requests. Please wait a minute and try again.", 429);
    try {
      return await handler(req, ctx);
    } catch (err) {
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, err);
      return jsonError("Something went wrong on our side. Please try again.", 500);
    }
  };
}

// 5 wrong PINs for a phone number locks PIN checks for that number for 15 minutes.
export const pinLocked = (phone: string) => (pinFails.get(phone)?.until ?? 0) > Date.now();
export function recordPinAttempt(phone: string, ok: boolean) {
  if (ok) return void pinFails.delete(phone);
  const f = pinFails.get(phone) ?? { n: 0, until: 0 };
  if (++f.n >= 5) Object.assign(f, { n: 0, until: Date.now() + 15 * 60_000 });
  pinFails.set(phone, f);
}
export const PIN_LOCKED_MESSAGE = "Too many wrong PINs. Try again in 15 minutes.";
