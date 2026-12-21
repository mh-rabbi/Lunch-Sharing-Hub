import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "forest" | "ghost" | "danger";
export type ButtonSize = "md" | "sm";

const VARIANTS: Record<ButtonVariant, string> = {
  // Lime on forest: landing / dark areas. Lifts with a lime glow.
  primary:
    "bg-lime text-forest enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_8px_20px_-8px_var(--lime)]",
  // Primary action on light surfaces.
  forest: "bg-action text-white enabled:hover:bg-action-hover",
  ghost: "border-current bg-transparent text-inherit enabled:hover:bg-ink/5",
  danger: "bg-red-soft text-red-ink enabled:hover:brightness-95",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-12 px-5 py-3",
  sm: "min-h-10 px-3.5 py-2 text-sm", // ≥ 40px tap target
};

/** Class string for button-styled elements (also usable on <Link>). */
export function buttonClass(
  variant: ButtonVariant = "forest",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent font-bold whitespace-nowrap transition duration-200",
    "disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Request in flight: disables the button. Pass the "…ing" label as children. */
  pending?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

export function Button({
  variant,
  size,
  pending = false,
  disabled,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClass(variant, size, className)}
      {...props}
    />
  );
}
