import type { BloodGroup } from "./compatibility";
import type { City, ServiceType, Urgency } from "./constants";

/** Public donor shape. Never contains pin_hash or manage_token_hash. */
export type Donor = {
  id: string;
  full_name: string;
  phone: string;
  blood_group: BloodGroup;
  city: City;
  locality: string;
  last_donated_on: string | null;
  is_available: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
};

export type BloodRequest = {
  id: string;
  patient_name: string;
  blood_group: BloodGroup;
  units: number;
  hospital: string;
  city: City;
  locality: string;
  contact_name: string;
  contact_phone: string;
  urgency: Urgency;
  needed_by: string;
  notes: string | null;
  status: "open" | "fulfilled";
  is_demo: boolean;
  created_at: string;
  fulfilled_at: string | null;
};

export type Service = {
  id: string;
  name: string;
  type: ServiceType;
  city: City;
  locality: string;
  phone: string;
  is_demo: boolean;
};

export type Stats = { donors: number; available: number; openRequests: number; cities: number };
