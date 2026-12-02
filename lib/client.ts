// Browser-side helpers: API calls, clipboard, time formatting, localStorage store.
import { useMemo, useSyncExternalStore } from "react";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api<T>(url: string, opts: { method?: string; json?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? (opts.json === undefined ? "GET" : "POST"),
      headers: opts.json === undefined ? undefined : { "content-type": "application/json" },
      body: opts.json === undefined ? undefined : JSON.stringify(opts.json),
    });
  } catch {
    throw new ApiError("You seem to be offline. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status, data.fields);
  return data as T;
}

export const fetcher = (url: string) => api(url);

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / non-secure contexts.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    return ok;
  }
}

// ---------- formatting ----------
export function timeAgo(iso: string, now: number) {
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

export function countdown(iso: string, now: number) {
  const diff = Date.parse(iso) - now;
  const mins = Math.floor(Math.abs(diff) / 60_000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  const span = days >= 1 ? `${days}d ${hrs % 24}h` : hrs >= 1 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
  return diff >= 0
    ? { label: `Needed in ${span}`, overdue: false, soon: diff < 3 * 3_600_000 }
    : { label: `Overdue by ${span}`, overdue: true, soon: true };
}

export const daysSince = (date: string, now: number) => Math.floor((now - Date.parse(date)) / 86_400_000);
export const formatDate = (d: string | number | Date) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const formatDateTime = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const prettyPhone = (p: string) => (/^\d{10}$/.test(p) ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p);
export const telHref = (p: string) => (/^\d{10}$/.test(p) ? `tel:+91${p}` : `tel:${p.replace(/[^\d+]/g, "")}`);
export const waHref = (phone: string | null, text: string) =>
  `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(text)}`;
export const groupLabel = (g: string) => g.replace("+", " positive").replace("-", " negative");
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

// ---------- localStorage-backed store (SSR safe, syncs across components and tabs) ----------
export const STORAGE = { myDonor: "raktsetu:my-donor", myRequests: "raktsetu:my-requests", theme: "raktsetu:theme" };
const storeListeners = new Set<() => void>();

function subscribeStore(cb: () => void) {
  storeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    storeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readRaw(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useStored<T>(key: string): T | null {
  const raw = useSyncExternalStore(subscribeStore, () => readRaw(key), () => null);
  return useMemo(() => {
    try {
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }, [raw]);
}

export function setStored(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  storeListeners.forEach((l) => l());
}

export const readStored = <T,>(key: string): T | null => {
  try {
    return JSON.parse(readRaw(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};

// ---------- a shared clock that ticks every 20s (keeps render pure) ----------
let clock = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const clockListeners = new Set<() => void>();
function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  clock = Date.now();
  timer ??= setInterval(() => {
    clock = Date.now();
    clockListeners.forEach((l) => l());
  }, 20_000);
  return () => {
    clockListeners.delete(cb);
    if (!clockListeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
export const useNow = () => useSyncExternalStore(subscribeClock, () => clock, () => 0);
