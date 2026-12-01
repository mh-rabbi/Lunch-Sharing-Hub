import { StatusBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/time";
import type { Person } from "@/types/api";

export type TicketStatus = "AVAILABLE" | "BOOKED" | "CANCELLED";

// Stub tint + ID colour per status, for light (glass) and dark (glass-dark) surfaces.
const STUB: Record<TicketStatus, { bg: string; light: string; dark: string }> =
  {
    AVAILABLE: {
      bg: "bg-orange/16",
      light: "text-orange-ink",
      dark: "text-orange-glow",
    },
    BOOKED: {
      bg: "bg-green/16",
      light: "text-green-ink",
      dark: "text-green-glow",
    },
    CANCELLED: {
      bg: "bg-red/16",
      light: "text-red-ink",
      dark: "text-red-glow",
    },
  };

export interface MealTicketProps {
  /** Owner: the counter serves by this Enroll ID. */
  owner: Person;
  status: TicketStatus;
  /** Stub caption: "Owner" (default), "Your meal", "Collect for". */
  label?: string;
  /** Body heading; defaults to the owner's name. */
  title?: React.ReactNode;
  /** ISO listing time → "Listed 9:42 AM". */
  listedAt?: string;
  /** Active booker → "Booker 1032 Name". */
  booker?: Person | null;
  /** Replaces the default meta line (listed time + booker). */
  meta?: React.ReactNode;
  /** Replaces the default status badge; `null` hides it. */
  badge?: React.ReactNode;
  /** Action (e.g. Book button). Shown instead of the badge. */
  action?: React.ReactNode;
  /** My own meal: forest outline. */
  mine?: boolean;
  /** "dark" on forest surfaces (hero, product preview). */
  variant?: "light" | "dark";
  className?: string;
  style?: React.CSSProperties;
}

/** The signature perforated meal ticket (design §7). */
export function MealTicket({
  owner,
  status,
  label = "Owner",
  title,
  listedAt,
  booker,
  meta,
  badge,
  action,
  mine = false,
  variant = "light",
  className,
  style,
}: MealTicketProps) {
  const dark = variant === "dark";
  const stub = STUB[status];
  const defaultMeta = (listedAt || booker) && (
    <>
      {listedAt && <>Listed {formatTime(listedAt)}</>}
      {listedAt && booker && " · "}
      {booker && (
        <>
          Booker <span className="font-mono">{booker.enrollId}</span>{" "}
          {booker.name}
        </>
      )}
    </>
  );
  const metaLine = meta ?? defaultMeta;

  return (
    <article
      aria-label={`Meal of ${owner.enrollId} ${owner.name}`}
      style={style}
      className={cn(
        "relative flex overflow-hidden rounded-ticket",
        dark ? "glass-dark text-on-dark" : "glass",
        mine && "outline-2 outline-forest-2",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex min-w-24 shrink-0 flex-col justify-center border-r-2 border-dashed px-4 py-3.5",
          dark ? "border-white/22" : "border-line",
          stub.bg,
        )}
      >
        <small
          className={cn(
            "text-[11px]",
            dark ? "text-on-dark-muted" : "text-muted",
          )}
        >
          {label}
        </small>
        <b
          className={cn(
            "font-mono text-[28px] leading-none font-bold tracking-[-0.04em]",
            dark ? stub.dark : stub.light,
          )}
        >
          {owner.enrollId}
        </b>
        {/* Perforation notches, centred on the dashed edge */}
        {(["-top-2", "-bottom-2"] as const).map((pos) => (
          <span
            key={pos}
            aria-hidden
            className={cn(
              "absolute -right-[8px] size-3.5 rounded-full border",
              pos,
              dark ? "border-white/22" : "border-glass-border",
            )}
          />
        ))}
      </div>

      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 px-4 py-3.5">
        <div className="min-w-0">
          <b className="block truncate">{title ?? owner.name}</b>
          {metaLine && (
            <div
              className={cn(
                "text-[13px]",
                dark ? "text-on-dark-muted" : "text-muted",
              )}
            >
              {metaLine}
            </div>
          )}
        </div>
        {action ??
          (badge === undefined ? <StatusBadge status={status} /> : badge)}
      </div>
    </article>
  );
}

/** Loading placeholder with the ticket's shape. */
export function MealTicketSkeleton() {
  return (
    <div aria-hidden className="flex overflow-hidden rounded-ticket glass">
      <div className="flex min-w-24 flex-col justify-center gap-2 border-r-2 border-dashed border-line px-4 py-3.5">
        <Skeleton className="h-2.5 w-10" />
        <Skeleton className="h-6 w-14" />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-2 px-4 py-3.5">
        <Skeleton className="w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}
