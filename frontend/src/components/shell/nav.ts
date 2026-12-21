import {
  CalendarDays,
  ClipboardList,
  FileChartColumn,
  HandPlatter,
  House,
  KeyRound,
  Share2,
  ShieldCheck,
  Ticket,
  Upload,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that also mark this item active. */
  also?: string[];
}

export const EMPLOYEE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: House },
  {
    href: "/meals",
    label: "Today's meals",
    icon: UtensilsCrossed,
    also: ["/meal"],
  },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/my-bookings", label: "My bookings", icon: Ticket },
  { href: "/my-shares", label: "My sharing", icon: Share2 },
  { href: "/profile", label: "Password", icon: KeyRound },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: House },
  { href: "/admin/employees", label: "Employees", icon: Users },
  { href: "/admin/employees/import", label: "Bulk upload", icon: Upload },
  { href: "/admin/meals", label: "Meals", icon: UtensilsCrossed },
  { href: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  {
    href: "/admin/reports",
    label: "Reports & audit",
    icon: FileChartColumn,
    also: ["/admin/audit-logs"],
  },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarDays },
];

/** Cross-link between the two apps (admins use both). */
export const TO_EMPLOYEE_APP: NavItem = {
  href: "/dashboard",
  label: "My lunch",
  icon: HandPlatter,
};
export const TO_ADMIN_APP: NavItem = {
  href: "/admin",
  label: "Admin",
  icon: ShieldCheck,
};

const strip = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

/** Most specific matching item wins (so /admin/employees/import ≠ Employees). */
export function activeHref(pathname: string, items: NavItem[]): string | null {
  const path = strip(pathname);
  let best: { href: string; len: number } | null = null;
  for (const item of items) {
    for (const prefix of [item.href, ...(item.also ?? [])]) {
      if (path === prefix || path.startsWith(prefix + "/")) {
        if (!best || prefix.length > best.len)
          best = { href: item.href, len: prefix.length };
      }
    }
  }
  return best?.href ?? null;
}
