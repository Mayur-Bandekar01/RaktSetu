"use client";

import { useState, type ChangeEvent } from "react";
import type { z } from "zod";
import { ApiError } from "./client";
import { fieldErrors } from "./schemas";

type Values = Record<string, string | boolean>;

/** Tiny form state + Zod validation helper shared by all forms. Inputs use id `${idPrefix}-${field}`. */
export function useForm<V extends Values>(schema: z.ZodType, initial: V, idPrefix: string) {
  const [values, setValues] = useState<V>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const focusFirst = (errs: Record<string, string>) => {
    const first = Object.keys(errs)[0];
    if (first) document.getElementById(`${idPrefix}-${first}`)?.focus();
  };

  const bind = (key: keyof V & string) => ({
    value: values[key] as string,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const v = e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value;
      setValues((prev) => ({ ...prev, [key]: v }));
      if (errors[key]) setErrors(({ [key]: _gone, ...rest }) => rest);
    },
  });

  /** Validates `payload` (defaults to the raw values). Returns true when valid. */
  function validate(payload: unknown = values) {
    const result = schema.safeParse(payload);
    if (result.success) {
      setErrors({});
      return true;
    }
    const errs = fieldErrors(result.error);
    setErrors(errs);
    focusFirst(errs);
    return false;
  }

  /** Shows server-side field errors (400/409) inline. Returns true if any were shown. */
  function showServerErrors(err: unknown) {
    if (err instanceof ApiError && err.fields && Object.keys(err.fields).length) {
      setErrors(err.fields);
      focusFirst(err.fields);
      return true;
    }
    return false;
  }

  return {
    values,
    setValues,
    errors,
    bind,
    validate,
    showServerErrors,
    submitting,
    setSubmitting,
    reset: () => setValues(initial),
  };
}
