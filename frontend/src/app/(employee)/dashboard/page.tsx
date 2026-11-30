"use client";

// Placeholder until Phase F4 (employee dashboard).
import { EmptyState, PageTitle } from "@/components/ui/Card";
import { useMe } from "@/lib/auth/AuthProvider";

export default function DashboardPage() {
  const me = useMe();
  return (
    <>
      <PageTitle>Hello, {me.name.split(" ")[0]}.</PageTitle>
      <EmptyState className="mt-6">
        The dashboard arrives in the next phase.
      </EmptyState>
    </>
  );
}
