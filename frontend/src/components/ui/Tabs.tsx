import Link from "next/link";
import { cn } from "@/lib/cn";

const pill =
  "inline-flex min-h-10 items-center rounded-full border border-line px-4 py-2 font-medium";
const active = "border-action bg-action text-white";

/** Pill tabs that link between sibling pages (design .tabs). */
export function LinkTabs({
  items,
  current,
  label,
}: {
  items: { href: string; label: string }[];
  current: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="my-[18px] flex flex-wrap gap-1.5">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={cn(pill, t.href === current && active)}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Non-interactive step indicator (bulk upload: Upload → Preview → Import). */
export function Steps({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <ol aria-label="Progress" className="my-[18px] flex flex-wrap gap-1.5">
      {steps.map((s, i) => (
        <li
          key={s}
          aria-current={i === current ? "step" : undefined}
          className={cn(pill, i <= current && active)}
        >
          {i + 1} {s}
        </li>
      ))}
    </ol>
  );
}
