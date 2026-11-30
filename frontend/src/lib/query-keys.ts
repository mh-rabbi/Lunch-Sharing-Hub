// Central TanStack Query keys (plan §5). Invalidate by prefix, e.g. qk.calendar.all.

type Params = object;

export const qk = {
  me: ["me"] as const,
  settings: ["settings"] as const,
  todayMeals: ["meals", "today"] as const,
  dashboard: ["dashboard", "me"] as const,
  meal: (id: string) => ["meal", id] as const,
  myShares: (p: Params) => ["meals", "my-shares", p] as const,
  myBookings: (p: Params) => ["bookings", "my", p] as const,
  calendar: {
    all: ["calendar"] as const,
    month: (month: string | undefined) =>
      ["calendar", "month", month ?? "current"] as const,
    day: (date: string) => ["calendar", "day", date] as const,
  },
  counter: (key: string) => ["counter", key] as const,
  admin: {
    all: ["admin"] as const,
    dashboard: ["admin", "dashboard"] as const,
    employees: (p: Params) => ["admin", "employees", p] as const,
    imports: ["admin", "imports"] as const,
    meals: (p: Params) => ["admin", "meals", p] as const,
    bookings: (p: Params) => ["admin", "bookings", p] as const,
    report: (date: string) => ["admin", "report", date] as const,
    audit: (p: Params) => ["admin", "audit", p] as const,
  },
};
