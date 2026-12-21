"use client";

import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";

export interface HistoryFilterValue {
  from: string;
  to: string;
  status: string;
}
export const EMPTY_FILTERS: HistoryFilterValue = {
  from: "",
  to: "",
  status: "",
};

/** From / To / Status filters for paginated history lists. */
export function HistoryFilters({
  value,
  onChange,
  statuses,
}: {
  value: HistoryFilterValue;
  onChange: (next: HistoryFilterValue) => void;
  statuses: { value: string; label: string }[];
}) {
  const set = (patch: Partial<HistoryFilterValue>) =>
    onChange({ ...value, ...patch });
  const active = value.from || value.to || value.status;
  return (
    <div className="my-5 flex flex-wrap items-end gap-3">
      <Field label="From" className="mt-0 w-[170px]">
        <Input
          type="date"
          value={value.from}
          max={value.to || undefined}
          onChange={(e) => set({ from: e.target.value })}
        />
      </Field>
      <Field label="To" className="mt-0 w-[170px]">
        <Input
          type="date"
          value={value.to}
          min={value.from || undefined}
          onChange={(e) => set({ to: e.target.value })}
        />
      </Field>
      <Field label="Status" className="mt-0 w-[170px]">
        <Select
          value={value.status}
          onChange={(e) => set({ status: e.target.value })}
        >
          <option value="">All</option>
          {statuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>
      {active && (
        <Button
          variant="ghost"
          size="sm"
          className="mb-1"
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}
