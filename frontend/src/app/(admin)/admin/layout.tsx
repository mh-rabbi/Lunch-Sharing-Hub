import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/lib/auth/guards";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth role="ADMIN">
      <AppShell app="admin">{children}</AppShell>
    </RequireAuth>
  );
}
