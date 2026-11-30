import { cn } from "@/lib/cn";

/** Glass tile: big display number + small muted label. */
export function StatTile({
  value,
  label,
  compact = false,
  valueClassName,
  className,
}: {
  value: React.ReactNode;
  label: string;
  compact?: boolean;
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-card glass",
        compact ? "p-3" : "p-[18px]",
        className,
      )}
    >
      <b
        className={cn(
          "block font-display leading-none font-extrabold",
          compact ? "text-[28px]" : "text-[40px]",
          valueClassName,
        )}
      >
        {value}
      </b>
      <span className="text-[13px] text-muted">{label}</span>
    </div>
  );
}

/** Responsive stat row (auto-fit, min 150px). */
export function StatGrid({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "my-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5",
        className,
      )}
      {...props}
    />
  );
}
