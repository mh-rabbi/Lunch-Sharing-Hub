"use client";

import { Suspense } from "react";
import { CalendarView } from "@/components/calendar/CalendarView";
import { PageTitle } from "@/components/ui/Card";
import { useMe } from "@/lib/auth/AuthProvider";

export default function CalendarPage() {
  const me = useMe();
  return (
    <>
      <PageTitle>Activity calendar</PageTitle>
      <Suspense>
        <CalendarView myEnrollId={me.enrollId} />
      </Suspense>
    </>
  );
}
