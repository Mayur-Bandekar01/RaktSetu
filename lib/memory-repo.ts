import "server-only";
import { randomUUID } from "node:crypto";
import type { BloodGroup } from "./compatibility";
import type { City, ServiceType, Urgency } from "./constants";
import type { Repo } from "./repo";
import { SEED_DONORS, SEED_PIN_HASH, SEED_REQUESTS, SEED_SERVICES, seedDonorPhone } from "./seed-data";
import type { BloodRequest, Donor, Service } from "./types";

// Fallback used only when SUPABASE_URL / SUPABASE_SECRET_KEY are missing, so the app keeps working.
// shortcut: data lives in this server process and resets on restart; configure Supabase for persistence.

type DonorRow = Donor & { pin_hash: string; manage_token_hash: string | null; age: number };
type RequestRow = BloodRequest & { manage_token_hash: string | null };

const iso = (msFromNow: number) => new Date(Date.now() + msFromNow).toISOString();
const MIN = 60_000;
const DAY = 86_400_000;

// globalThis: each route bundle may load its own copy of this module; they must share one store.
const g = globalThis as typeof globalThis & { __raktsetuStore?: ReturnType<typeof createStore> };
const store = (g.__raktsetuStore ??= createStore());

function createStore() {
  const donors: DonorRow[] = SEED_DONORS.map(([full_name, group, city, locality, age, days, available], i) => ({
    id: randomUUID(),
    full_name,
    phone: seedDonorPhone(i),
    blood_group: group as BloodGroup,
    city: city as City,
    locality,
    age,
    last_donated_on: days === null ? null : iso(-days * DAY).slice(0, 10),
    is_available: available,
    is_demo: true,
    pin_hash: SEED_PIN_HASH,
    manage_token_hash: null,
    created_at: iso(-30 * DAY),
    updated_at: iso(-((i * 47) % 2900 + 5) * MIN),
  }));
  const requests: RequestRow[] = SEED_REQUESTS.map(({ neededInHours, postedMinutesAgo, ...r }) => ({
    ...r,
    id: randomUUID(),
    blood_group: r.blood_group as BloodGroup,
    city: r.city as City,
    urgency: r.urgency as Urgency,
    needed_by: iso(neededInHours * 60 * MIN),
    status: "open",
    is_demo: true,
    manage_token_hash: null,
    created_at: iso(-postedMinutesAgo * MIN),
    fulfilled_at: null,
  }));
  const services: Service[] = SEED_SERVICES.map(([name, type, city, locality, phone]) => ({
    id: randomUUID(),
    name,
    type: type as ServiceType,
    city: city as City,
    locality,
    phone,
    is_demo: true,
  }));
  return { donors, requests, services };
}

const publicDonor = ({ pin_hash: _p, manage_token_hash: _t, age: _a, ...d }: DonorRow): Donor => d;
const publicRequest = ({ manage_token_hash: _t, ...r }: RequestRow): BloodRequest => r;
const byNewest = <T,>(key: keyof T) => (a: T, b: T) => String(b[key]).localeCompare(String(a[key]));

export const memoryRepo: Repo = {
  async listDonors({ groups, city, locality, available }) {
    const needle = locality?.toLowerCase();
    return store.donors
      .filter(
        (d) =>
          (!groups || groups.includes(d.blood_group)) &&
          (!city || d.city === city) &&
          (!needle || d.locality.toLowerCase().includes(needle)) &&
          (available === undefined || d.is_available === available),
      )
      .sort(byNewest("updated_at"))
      .map(publicDonor);
  },

  async insertDonor(d) {
    if (store.donors.some((x) => x.phone === d.phone)) return "duplicate";
    const now = iso(0);
    const row: DonorRow = { ...d, id: randomUUID(), is_demo: false, created_at: now, updated_at: now };
    store.donors.push(row);
    return publicDonor(row);
  },

  async findDonor(by) {
    const row = store.donors.find((d) => ("id" in by ? d.id === by.id : d.phone === by.phone));
    return row ? { donor: publicDonor(row), pin_hash: row.pin_hash, manage_token_hash: row.manage_token_hash } : null;
  },

  async setAvailability(id, available) {
    const row = store.donors.find((d) => d.id === id);
    if (!row) return null;
    Object.assign(row, { is_available: available, updated_at: iso(0) });
    return publicDonor(row);
  },

  async listRequests({ status, bloodGroup, city }) {
    return store.requests
      .filter((r) => r.status === status && (!bloodGroup || r.blood_group === bloodGroup) && (!city || r.city === city))
      .sort(byNewest(status === "open" ? "created_at" : "fulfilled_at"))
      .map(publicRequest);
  },

  async insertRequest(r) {
    const row: RequestRow = { ...r, id: randomUUID(), status: "open", is_demo: false, created_at: iso(0), fulfilled_at: null };
    store.requests.push(row);
    return publicRequest(row);
  },

  async findRequestSecrets(id) {
    const row = store.requests.find((r) => r.id === id);
    return row ? { status: row.status, manage_token_hash: row.manage_token_hash } : null;
  },

  async fulfillRequest(id) {
    const row = store.requests.find((r) => r.id === id && r.status === "open");
    if (!row) return null;
    Object.assign(row, { status: "fulfilled", fulfilled_at: iso(0) });
    return publicRequest(row);
  },

  async listServices(city) {
    return store.services.filter((s) => !city || s.city === city);
  },

  async stats() {
    return {
      donors: store.donors.length,
      available: store.donors.filter((d) => d.is_available).length,
      openRequests: store.requests.filter((r) => r.status === "open").length,
      cities: new Set(store.donors.map((d) => d.city)).size,
    };
  },
};
