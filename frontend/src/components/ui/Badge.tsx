import { cn } from "@/lib/cn";
import type { BookingStatus, MealStatus } from "@/types/api";

export type BadgeTone = "available" | "booked" | "cancelled" | "neutral";

const TONES: Record<BadgeTone, string> = {
  available: "bg-orange-soft text-orange-ink",
  booked: "bg-green-soft text-green-ink",
  cancelled: "bg-red-soft text-red-ink",
  neutral: "bg-line text-muted",
};

/** Status pill with a leading dot. Always carries a text label (never colour only). */
export function Badge({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-xs font-bold whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {dot && (
        <span
          aria-hidden
          className="size-[7px] shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
}

const STATUS: Record<MealStatus | BookingStatus, [BadgeTone, string]> = {
  AVAILABLE: ["available", "Available"],
  BOOKED: ["booked", "Booked"],
  CONFIRMED: ["booked", "Confirmed"],
  CANCELLED: ["cancelled", "Cancelled"],
};

/** Badge for a meal or booking status. */
export function StatusBadge({
  status,
  className,
}: {
  status: MealStatus | BookingStatus;
  className?: string;
}) {
  const [tone, label] = STATUS[status];
  return (
    <Badge tone={tone} className={className}>
      {label}
    </Badge>
  );
}
