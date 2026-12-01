"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

const MAX_BYTES = 1024 * 1024;
const ACCEPT = [".csv", ".xlsx"];

/** Client-side pre-check (the server validates again). Returns an error sentence or null. */
export function checkImportFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!ACCEPT.some((ext) => name.endsWith(ext)))
    return "Choose a CSV or XLSX file.";
  if (file.size > MAX_BYTES) return "This file is larger than 1 MB.";
  if (file.size === 0) return "This file is empty.";
  return null;
}

/** Dashed drop zone; click or drag a file (design §13). Turns green on hover/drag. */
export function DropZone({
  onFile,
  disabled = false,
  error,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const id = useId();
  const [over, setOver] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const file = e.dataTransfer.files[0];
          if (file && !disabled) onFile(file);
        }}
        className={cn(
          "block cursor-pointer rounded-card border-2 border-dashed border-line glass p-11 text-center transition-colors",
          "focus-within:outline-3 focus-within:outline-orange hover:border-green hover:bg-green-soft",
          over && "border-green bg-green-soft",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <b>
          {disabled ? "Checking file…" : "Drag a file here or click to choose"}
        </b>
        <p className="mt-1 text-[13px] text-muted">
          Nothing is created until you confirm.
        </p>
        <input
          id={id}
          type="file"
          accept={ACCEPT.join(",")}
          className="sr-only"
          disabled={disabled}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow choosing the same file again
            if (file) onFile(file);
          }}
        />
      </label>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-[13px] text-red-ink"
        >
          {error}
        </p>
      )}
    </div>
  );
}
