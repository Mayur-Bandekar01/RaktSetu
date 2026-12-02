import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BloodGroup } from "./compatibility";
import { CITIES, type City } from "./constants";
import { getSupabase } from "./db";
import { memoryRepo } from "./memory-repo";
import type { BloodRequest, Donor, Service, Stats } from "./types";

export type DonorFilters = { groups?: readonly BloodGroup[]; city?: City; locality?: string; available?: boolean };
export type NewDonor = Pick<
  Donor,
  "full_name" | "phone" | "blood_group" | "city" | "locality" | "last_donated_on" | "is_available"
> & {
  age: number;
  pin_hash: string;
  manage_token_hash: string;
};
export type DonorWithSecrets = { donor: Donor; pin_hash: string | null; manage_token_hash: string | null };
export type RequestFilters = { status: "open" | "fulfilled"; bloodGroup?: BloodGroup; city?: City };
export type NewRequest = Omit<BloodRequest, "id" | "status" | "is_demo" | "created_at" | "fulfilled_at"> & {
  manage_token_hash: string;
};
export type RequestSecrets = { status: BloodRequest["status"]; manage_token_hash: string | null };

export interface Repo {
  listDonors(f: DonorFilters): Promise<Donor[]>;
  insertDonor(d: NewDonor): Promise<Donor | "duplicate">;
  findDonor(by: { id: string } | { phone: string }): Promise<DonorWithSecrets | null>;
  setAvailability(id: string, available: boolean): Promise<Donor | null>;
  listRequests(f: RequestFilters): Promise<BloodRequest[]>;
  insertRequest(r: NewRequest): Promise<BloodRequest>;
  findRequestSecrets(id: string): Promise<RequestSecrets | null>;
  fulfillRequest(id: string): Promise<BloodRequest | null>;
  listServices(city?: City): Promise<Service[]>;
  stats(): Promise<Stats>;
}

// Explicit column lists: secrets (pin_hash, manage_token_hash) are never selected for public responses.
export const DONOR_COLUMNS =
  "id,full_name,phone,blood_group,city,locality,last_donated_on,is_available,is_demo,created_at,updated_at";
export const REQUEST_COLUMNS =
  "id,patient_name,blood_group,units,hospital,city,locality,contact_name,contact_phone,urgency,needed_by,notes,status,is_demo,created_at,fulfilled_at";
const SERVICE_COLUMNS = "id,name,type,city,locality,phone,is_demo";

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

function unwrap<T>({ data, error }: { data: unknown; error: unknown }): T {
  if (error) throw error;
  return data as T;
}

function supabaseRepo(sb: SupabaseClient): Repo {
  const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
    const { count, error } = await q;
    if (error) throw error;
    return count ?? 0;
  };

  return {
    async listDonors({ groups, city, locality, available }) {
      let q = sb.from("donors").select(DONOR_COLUMNS).order("updated_at", { ascending: false }).limit(200);
      if (groups) q = q.in("blood_group", groups as BloodGroup[]);
      if (city) q = q.eq("city", city);
      if (locality) q = q.ilike("locality", `%${escapeLike(locality)}%`);
      if (available !== undefined) q = q.eq("is_available", available);
      return unwrap<Donor[]>(await q);
    },

    async insertDonor(d) {
      const res = await sb.from("donors").insert(d).select(DONOR_COLUMNS).single();
      if (res.error?.code === "23505") return "duplicate"; // unique_violation on phone
      return unwrap<Donor>(res);
    },

    async findDonor(by) {
      const q = sb.from("donors").select(`${DONOR_COLUMNS},pin_hash,manage_token_hash`);
      const row = unwrap<(Donor & { pin_hash: string; manage_token_hash: string | null }) | null>(
        await ("id" in by ? q.eq("id", by.id) : q.eq("phone", by.phone)).maybeSingle(),
      );
      if (!row) return null;
      const { pin_hash, manage_token_hash, ...donor } = row;
      return { donor, pin_hash, manage_token_hash };
    },

    async setAvailability(id, available) {
      return unwrap<Donor | null>(
        await sb.from("donors").update({ is_available: available }).eq("id", id).select(DONOR_COLUMNS).maybeSingle(),
      );
    },

    async listRequests({ status, bloodGroup, city }) {
      let q = sb
        .from("blood_requests")
        .select(REQUEST_COLUMNS)
        .eq("status", status)
        .order(status === "open" ? "created_at" : "fulfilled_at", { ascending: false })
        .limit(100);
      if (bloodGroup) q = q.eq("blood_group", bloodGroup);
      if (city) q = q.eq("city", city);
      return unwrap<BloodRequest[]>(await q);
    },

    async insertRequest(r) {
      return unwrap<BloodRequest>(await sb.from("blood_requests").insert(r).select(REQUEST_COLUMNS).single());
    },

    async findRequestSecrets(id) {
      return unwrap<RequestSecrets | null>(
        await sb.from("blood_requests").select("status,manage_token_hash").eq("id", id).maybeSingle(),
      );
    },

    async fulfillRequest(id) {
      return unwrap<BloodRequest | null>(
        await sb
          .from("blood_requests")
          .update({ status: "fulfilled", fulfilled_at: new Date().toISOString() })
          .eq("id", id)
          .eq("status", "open")
          .select(REQUEST_COLUMNS)
          .maybeSingle(),
      );
    },

    async listServices(city) {
      let q = sb.from("services").select(SERVICE_COLUMNS).order("type").order("name");
      if (city) q = q.eq("city", city);
      return unwrap<Service[]>(await q);
    },

    async stats() {
      const head = { count: "exact" as const, head: true };
      const [donors, available, openRequests, cityCounts] = await Promise.all([
        count(sb.from("donors").select("id", head)),
        count(sb.from("donors").select("id", head).eq("is_available", true)),
        count(sb.from("blood_requests").select("id", head).eq("status", "open")),
        Promise.all(CITIES.map((c) => count(sb.from("donors").select("id", head).eq("city", c)))),
      ]);
      return { donors, available, openRequests, cities: cityCounts.filter(Boolean).length };
    },
  };
}

/** Supabase when configured, otherwise an in-memory store seeded with demo data. */
export function repo(): Repo {
  const sb = getSupabase();
  return sb ? supabaseRepo(sb) : memoryRepo;
}
