import { Suspense } from "react";
import { CalendarView } from "@/components/calendar/CalendarView";
import { PageTitle } from "@/components/ui/Card";

export default function AdminCalendarPage() {
  return (
    <>
      <PageTitle>Organisation calendar</PageTitle>
      <Suspense>
        <CalendarView />
      </Suspense>
    </>
  );
}
