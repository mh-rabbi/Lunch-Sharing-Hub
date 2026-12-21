import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateTime, formatTime } from "@/lib/time";
import type { ActivityItem } from "@/types/api";

function describe(a: ActivityItem): React.ReactNode {
  if (a.type === "SHARED") {
    return a.bookedBy ? (
      <>
        You shared your meal · booked by{" "}
        <span className="font-mono">{a.bookedBy.enrollId}</span>{" "}
        {a.bookedBy.name}
      </>
    ) : (
      "You shared your meal"
    );
  }
  return (
    <>
      You booked <span className="font-mono">{a.owner.enrollId}</span> ·{" "}
      {a.owner.name}
    </>
  );
}

/** My latest 10 events (design §11). */
export function ActivityList({
  items,
  today,
}: {
  items: ActivityItem[];
  today: string;
}) {
  return (
    <Card>
      <b>Recent activity</b>
      {items.length === 0 ? (
        <p className="mt-1.5 text-[13px] text-muted">
          Nothing yet. Meals you share or book show up here.
        </p>
      ) : (
        <ul className="mt-1">
          {items.map((a, i) => {
            const cancelled = a.status === "CANCELLED";
            return (
              <li
                key={`${a.type}-${a.at}-${i}`}
                className="border-b border-line py-2.5 last:border-b-0"
              >
                <Badge
                  tone={
                    cancelled
                      ? "cancelled"
                      : a.type === "SHARED"
                        ? "available"
                        : "booked"
                  }
                >
                  {cancelled
                    ? "Cancelled"
                    : a.type === "SHARED"
                      ? "Shared"
                      : "Booked"}
                </Badge>{" "}
                <span className="text-[13px]">{describe(a)}</span>
                <div className="text-[13px] text-muted">
                  {a.mealDate === today
                    ? `Today ${formatTime(a.at)}`
                    : formatDateTime(a.at)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
