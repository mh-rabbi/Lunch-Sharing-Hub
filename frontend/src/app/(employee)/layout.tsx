import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/lib/auth/guards";

/** Employee app (admins use it too, same booking rules). */
export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <AppShell app="employee">{children}</AppShell>
    </RequireAuth>
  );
}
