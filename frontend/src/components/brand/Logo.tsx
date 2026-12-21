import Link from "next/link";
import { cn } from "@/lib/cn";

/** Brand mark + wordmark. Pass `href` to make it a link. */
export function Logo({
  href,
  label = "LunchShare",
  className,
}: {
  href?: string;
  label?: string;
  className?: string;
}) {
  const content = (
    <>
      <span
        aria-hidden
        className="grid size-7 place-items-center rounded-[9px_9px_9px_2px] bg-forest text-[15px] text-lime ring-1 ring-white/20"
      >
        L
      </span>
      {label}
    </>
  );
  const cls = cn(
    "flex items-center gap-2 font-display text-[21px] font-extrabold tracking-[-0.03em]",
    className,
  );
  return href ? (
    <Link href={href} className={cls}>
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}
