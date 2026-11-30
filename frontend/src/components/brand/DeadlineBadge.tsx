import { Badge } from "@/components/ui/Badge";
import { formatHHmm } from "@/lib/time";

/** "Sharing & booking open until 1:45 PM" / "Sharing & booking closed" (server flag driven). */
export function DeadlineBadge({
  open,
  deadline,
}: {
  open: boolean;
  deadline: string;
}) {
  return open ? (
    <Badge tone="booked">
      Sharing &amp; booking open until {formatHHmm(deadline)}
    </Badge>
  ) : (
    <Badge tone="cancelled">Sharing &amp; booking closed</Badge>
  );
}
