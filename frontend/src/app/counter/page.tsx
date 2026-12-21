import type { Metadata } from "next";
import { Suspense } from "react";
import { CounterBoard } from "@/components/counter/CounterBoard";

export const metadata: Metadata = {
  title: "Counter",
  // The access key is in this page's URL: never leak it via the Referer header.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function CounterPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-counter bloom-dark" />}>
      <CounterBoard />
    </Suspense>
  );
}
