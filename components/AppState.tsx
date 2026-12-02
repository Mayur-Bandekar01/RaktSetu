"use client";

import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { BloodGroup } from "@/lib/compatibility";
import type { City } from "@/lib/constants";

export type Filters = {
  bloodGroup: BloodGroup | null;
  city: City | "";
  locality: string;
  available: boolean;
  compatible: boolean;
  sort: "available" | "recent";
};

export const DEFAULT_FILTERS: Filters = {
  bloodGroup: null,
  city: "",
  locality: "",
  available: false,
  compatible: false,
  sort: "available",
};

type AppState = {
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
  highlightId: string | null;
  setHighlightId: (id: string | null) => void;
  requestFormOpen: boolean;
  setRequestFormOpen: (open: boolean) => void;
};

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [requestFormOpen, setRequestFormOpen] = useState(false);
  const value = useMemo(
    () => ({ filters, setFilters, highlightId, setHighlightId, requestFormOpen, setRequestFormOpen }),
    [filters, highlightId, requestFormOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}

export const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ block: "start" });
