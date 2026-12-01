import { LinkTabs } from "@/components/ui/Tabs";

/** Reports & audit share one sidebar item; tabs switch between the two pages. */
export function ReportsTabs({
  current,
}: {
  current: "/admin/reports" | "/admin/audit-logs";
}) {
  return (
    <LinkTabs
      label="Reports and audit"
      current={current}
      items={[
        { href: "/admin/reports", label: "Daily report" },
        { href: "/admin/audit-logs", label: "Audit log" },
      ]}
    />
  );
}
