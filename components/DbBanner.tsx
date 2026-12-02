"use client";

import { Database } from "lucide-react";
import useSWR from "swr";

type Health = { ok: boolean; db: "connected" | "not configured" | "error"; error?: string };

export function DbBanner() {
  const { data, error } = useSWR<Health>("/api/health", { refreshInterval: 60_000 });
  if (!error && (!data || data.db === "connected")) return null;
  return (
    <div role="status" className="border-b border-warn/30 bg-warn-soft">
      <div className="container-x flex items-start gap-3 py-2.5 text-sm">
        <Database aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
        {error ? (
          <p>
            <strong>Database not connected.</strong> {error.message}
          </p>
        ) : (
          <p>
            <strong>Database not connected.</strong> Running on built-in sample data; changes reset when the server
            restarts. Add <code>SUPABASE_URL</code> and <code>SUPABASE_SECRET_KEY</code> to <code>.env.local</code>.
          </p>
        )}
      </div>
    </div>
  );
}
