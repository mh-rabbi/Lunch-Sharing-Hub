"use client";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";

/** Last-resort boundary for unexpected render errors (API errors are handled in place). */
export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo href="/" className="justify-center" />
        <h1 className="mt-8 text-[clamp(30px,4vw,44px)] font-extrabold">
          Something went wrong
        </h1>
        <p className="mt-2 text-muted">
          Try again. If it keeps happening, reload the page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={reset}>Try again</Button>
          <Button variant="ghost" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        </div>
      </div>
    </main>
  );
}
