"use client";

import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";

export type FilterField =
  | { key: string; label: string; type: "date" }
  | { key: string; label: string; type: "text"; placeholder?: string }
  | {
      key: string;
      label: string;
      type: "select";
      options: { value: string; label: string }[];
    };

/** Row of filter inputs for admin tables. Values are plain strings; "" = no filter. */
export function AdminFilters({
  fields,
  value,
  onChange,
  initial,
}: {
  fields: FilterField[];
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  /** Values "Reset" returns to (e.g. today's date). */
  initial: Record<string, string>;
}) {
  const set = (key: string, v: string) => onChange({ ...value, [key]: v });
  const changed = fields.some(
    (f) => (value[f.key] ?? "") !== (initial[f.key] ?? ""),
  );
  return (
    <div className="my-[18px] flex flex-wrap items-end gap-3">
      {fields.map((f) => (
        <Field key={f.key} label={f.label} className="mt-0 w-[170px]">
          {f.type === "select" ? (
            <Select
              value={value[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
            >
              <option value="">All</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              type={f.type}
              className={f.type === "text" ? "font-mono" : undefined}
              placeholder={f.type === "text" ? f.placeholder : undefined}
              value={value[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value.trim())}
            />
          )}
        </Field>
      ))}
      {changed && (
        <Button
          variant="ghost"
          size="sm"
          className="mb-1"
          onClick={() => onChange(initial)}
        >
          Reset filters
        </Button>
      )}
    </div>
  );
}

/** Drop empty strings so they aren't sent as query params. */
export const compact = <T extends Record<string, string>>(v: T) =>
  Object.fromEntries(
    Object.entries(v).filter(([, x]) => x !== ""),
  ) as Partial<T>;
