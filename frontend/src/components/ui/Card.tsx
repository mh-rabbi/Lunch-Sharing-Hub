import { cn } from "@/lib/cn";

export type CardTone = "glass" | "forest" | "solid";

const TONES: Record<CardTone, string> = {
  glass: "glass",
  // Forest call-to-action card (e.g. "Skipping lunch today?")
  forest:
    "border border-white/20 bg-[linear-gradient(135deg,rgba(15,59,44,.9),rgba(22,82,64,.72))] text-white shadow-glass",
  // Solid card for long lists/tables (no backdrop blur cost)
  solid: "border border-line bg-card shadow-glass",
};

export function Card({
  tone = "glass",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { tone?: CardTone }) {
  return (
    <div
      className={cn("rounded-card p-6", TONES[tone], className)}
      {...props}
    />
  );
}

/** Page heading (design §5: clamp(30px, 4vw, 44px), 800). */
export function PageTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn("text-[clamp(30px,4vw,44px)] font-extrabold", className)}
      {...props}
    />
  );
}

/** Section heading inside app pages. */
export function SectionTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-2xl", className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("h-3.5 skeleton", className)} />;
}

/** Empty state: one sentence telling the user what to do next. */
export function EmptyState({
  children,
  action,
  className,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("text-muted", className)}>
      <p>{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
