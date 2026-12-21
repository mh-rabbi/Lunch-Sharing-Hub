"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { ApiError } from "@/lib/api/client";
import { SlowServerBanner } from "@/components/ui/SlowServerBanner";
import { AuthProvider } from "@/lib/auth/AuthProvider";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Retry once on network/5xx only; 4xx answers are final.
        retry: (count, error) =>
          count < 1 &&
          !(
            error instanceof ApiError &&
            error.status >= 400 &&
            error.status < 500
          ),
        refetchIntervalInBackground: false,
        staleTime: 2_000,
      },
      mutations: { retry: false },
    },
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
      <SlowServerBanner />
      {/* Bottom-centre forest pill (design §7). Sonner renders an aria-live region. */}
      <Toaster
        position="bottom-center"
        duration={2600}
        offset={24}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "left-0 right-0 mx-auto flex w-fit max-w-[calc(100vw-32px)] items-center gap-2 rounded-full bg-forest/78 px-5 py-3 text-white shadow-[0_10px_30px_rgba(0,0,0,.25)] backdrop-blur-[14px]",
          },
        }}
      />
    </QueryClientProvider>
  );
}
