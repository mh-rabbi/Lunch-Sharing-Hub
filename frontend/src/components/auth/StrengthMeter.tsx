import { cn } from "@/lib/cn";
import { passwordStrength } from "@/lib/validation";

// Segment colour by score: Weak red, Fair orange, Good yellow, Strong green (design §10).
const COLORS = ["", "bg-red", "bg-orange", "bg-yellow", "bg-green"] as const;

/** Four-segment password strength bar. The text label is rendered by the caller (Field hint). */
export function StrengthMeter({ value }: { value: string }) {
  const score = passwordStrength(value);
  return (
    <div aria-hidden className="mt-2 flex gap-1">
      {[0, 1, 2, 3].map((i) => (
        <i
          key={i}
          className={cn(
            "h-[5px] flex-1 rounded-full transition-colors duration-300",
            i < score ? COLORS[score] : "bg-line",
          )}
        />
      ))}
    </div>
  );
}
