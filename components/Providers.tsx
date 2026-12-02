"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import { fetcher } from "@/lib/client";
import { AppStateProvider } from "./AppState";
import { ToastProvider } from "./Toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher,
        refreshInterval: 15_000, // a request posted on one device shows up on others
        revalidateOnFocus: true,
        keepPreviousData: true,
        errorRetryCount: 2,
      }}
    >
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppStateProvider>{children}</AppStateProvider>
        </ToastProvider>
      </MotionConfig>
    </SWRConfig>
  );
}
