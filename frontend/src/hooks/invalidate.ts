import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { qk } from "@/lib/query-keys";

/** After any meal/booking change: refresh everything that shows today's state (plan §2.7). */
export function useInvalidateMeals() {
  const qc = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.todayMeals }),
        qc.invalidateQueries({ queryKey: qk.dashboard }),
        qc.invalidateQueries({ queryKey: qk.admin.dashboard }),
        qc.invalidateQueries({ queryKey: qk.calendar.all }),
        qc.invalidateQueries({ queryKey: ["meals", "my-shares"] }),
        qc.invalidateQueries({ queryKey: ["bookings", "my"] }),
        qc.invalidateQueries({ queryKey: ["admin", "meals"] }),
        qc.invalidateQueries({ queryKey: ["admin", "bookings"] }),
        qc.invalidateQueries({ queryKey: ["meal"] }),
      ]),
    [qc],
  );
}
