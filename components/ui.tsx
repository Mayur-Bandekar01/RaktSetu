"use client";

import { LoaderCircle, TriangleExclamationPoint } from "lucide-react";
import type { ChangeEvent, ComponentProps, ReactNode } from "react";
import { groupLabel } from "@/lib/client";
import { normalizePhone } from "@/lib/schemas";

/** Props that wire an input to its label and inline error. */
export const inputProps = (id: string, name: string, error?: string, hint?: boolean) => ({
  id,
  name,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

/** Indian mobile input: fixed +91 prefix, keeps only the 10-digit number (pasted "+91 98765-43210" works too). */
export function PhoneInput({
  value,
  onChange,
  ...rest
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted">
        +91
      </span>
      <input
        {...rest}
        value={value}
        onChange={(e) => {
          e.target.value = normalizePhone(e.target.value).slice(0, 10);
          onChange(e);
        }}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98765 43210"
        className="input pl-12 tabular-nums tracking-wide"
      />
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  className = "",
  children,
}: {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          <TriangleExclamationPoint aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  tone = "primary",
  size = "md",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  tone?: "primary" | "ok";
  size?: "md" | "lg";
}) {
  const lg = size === "lg";
  const on = tone === "ok" ? "bg-ok" : "bg-primary";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group flex min-h-12 cursor-pointer items-center gap-3 rounded-xl text-left disabled:cursor-not-allowed disabled:opacity-55"
    >
      <span
        aria-hidden
        className={`relative inline-flex shrink-0 rounded-full transition-colors duration-200 ${
          lg ? "h-9 w-16" : "h-7 w-12"
        } ${checked ? on : "bg-switch-off"}`}
      >
        <span
          className={`absolute top-1 left-1 rounded-full bg-white shadow-md transition-transform duration-200 ${
            lg ? "size-7" : "size-5"
          } ${checked ? (lg ? "translate-x-7" : "translate-x-5") : ""}`}
        />
      </span>
      <span className="min-w-0">
        <span className={`block font-medium ${lg ? "text-base" : "text-sm"}`}>{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    </button>
  );
}

export function BloodBadge({ group, size = "md" }: { group: string; size?: "sm" | "md" | "lg" }) {
  const cls =
    size === "lg" ? "h-14 min-w-14 text-xl" : size === "sm" ? "h-8 min-w-10 text-sm" : "h-11 min-w-12 text-lg";
  return (
    <span
      role="img"
      aria-label={`Blood group ${groupLabel(group)}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-primary-soft px-2 font-display font-extrabold text-primary-text ring-1 ring-primary/25 ${cls}`}
    >
      {group}
    </span>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
  action,
}: {
  id: string;
  eyebrow: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="h2 mt-2">
          {title}
        </h2>
        {children && <p className="mt-2 text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export const Spinner = () => <LoaderCircle aria-hidden className="size-4 animate-spin" />;

export const DemoTag = () => (
  <span className="pill bg-info-soft text-info" title="Fictional sample data for the demo">
    Sample
  </span>
);

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center px-6 py-12 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-text">{icon}</div>
      <p className="mt-4 font-display text-lg font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}
