"use client";

import { mutate } from "swr";
import { api } from "./client";
import type { Donor } from "./types";

const isDonorList = (key: unknown) => typeof key === "string" && key.startsWith("/api/donors?");

/** Patches one donor inside every cached directory list (optimistic UI). */
export const patchDonorLists = (id: string, patch: Partial<Donor>) =>
  mutate(
    isDonorList,
    (data?: { donors: Donor[] }) => data && { donors: data.donors.map((d) => (d.id === id ? { ...d, ...patch } : d)) },
    { revalidate: false },
  );

export const refreshDonorLists = () => mutate(isDonorList);

/** Optimistically flips availability everywhere, saves it, and rolls back on failure. */
export async function changeAvailability(
  donor: Donor,
  next: boolean,
  auth: { token: string } | { phone: string; pin: string },
): Promise<Donor> {
  patchDonorLists(donor.id, { is_available: next });
  try {
    const { donor: saved } = await api<{ donor: Donor }>(`/api/donors/${donor.id}/availability`, {
      method: "PATCH",
      json: { is_available: next, ...auth },
    });
    patchDonorLists(donor.id, saved);
    refreshDonorLists();
    mutate("/api/stats");
    return saved;
  } catch (err) {
    patchDonorLists(donor.id, { is_available: donor.is_available });
    throw err;
  }
}
