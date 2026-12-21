"use client";

import { createContext, useContext, useId, useState } from "react";
import { cn } from "@/lib/cn";

// <Field label error hint> wires the label, error and hint to the control
// inside it (Input, Textarea, Select, PasswordInput) through context.

interface FieldCtx {
  id: string;
  describedBy?: string;
  invalid: boolean;
}
const FieldContext = createContext<FieldCtx | null>(null);

export function Field({
  label,
  error,
  hint,
  id: idProp,
  className,
  children,
}: {
  label: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <FieldContext value={{ id, describedBy, invalid: !!error }}>
      <div className={cn("mt-3.5 first:mt-0", className)}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
          {label}
        </label>
        {children}
        {error && (
          <p id={errorId} className="mt-1.5 text-[13px] text-red-ink">
            {error}
          </p>
        )}
        {hint && (
          <div id={hintId} className="mt-1.5 text-[13px] text-muted">
            {hint}
          </div>
        )}
      </div>
    </FieldContext>
  );
}

/** Merge Field context (id, aria-*) into a control's props. */
function useFieldProps<P extends { id?: string }>(props: P) {
  const ctx = useContext(FieldContext);
  if (!ctx) return props;
  return {
    ...props,
    id: props.id ?? ctx.id,
    "aria-invalid": ctx.invalid || undefined,
    "aria-describedby": ctx.describedBy,
  };
}

const control =
  "w-full rounded-ticket border-[1.5px] border-line bg-glass px-3.5 py-3 text-ink backdrop-blur-[16px] backdrop-saturate-[160%] placeholder:text-muted/70 " +
  "focus:border-forest-2 focus:shadow-[0_0_0_4px_rgba(34,160,107,.18)] focus:outline-none focus-visible:outline-none " +
  "aria-invalid:border-red disabled:cursor-not-allowed disabled:opacity-60";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  ref?: React.Ref<HTMLInputElement>;
};

export function Input({ className, ...props }: InputProps) {
  return <input className={cn(control, className)} {...useFieldProps(props)} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: React.Ref<HTMLTextAreaElement>;
}) {
  return (
    <textarea
      className={cn(control, "resize-none", className)}
      {...useFieldProps(props)}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  ref?: React.Ref<HTMLSelectElement>;
}) {
  return (
    <select
      className={cn(control, "pr-8", className)}
      {...useFieldProps(props)}
    />
  );
}

/** Password input with a Show/Hide toggle button. */
export function PasswordInput({
  className,
  ...props
}: Omit<InputProps, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        type={visible ? "text" : "password"}
        className={cn("pr-18", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-2 min-h-10 -translate-y-1/2 rounded-lg px-2.5 text-sm font-medium text-muted hover:text-ink"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

/** Checkbox with inline label (e.g. "Keep me signed in"). */
export function Checkbox({
  label,
  className,
  ...props
}: Omit<InputProps, "type"> & { label: React.ReactNode }) {
  return (
    <label
      className={cn(
        "mt-3.5 flex min-h-10 items-center gap-2 text-sm",
        className,
      )}
    >
      <input type="checkbox" className="size-4 accent-forest" {...props} />
      {label}
    </label>
  );
}
