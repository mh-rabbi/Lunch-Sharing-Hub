import { render } from "@testing-library/react";
import { vi } from "vitest";
import { Providers } from "@/app/providers";
import { RequireAuth } from "@/lib/auth/guards";
import { tokenStore } from "@/lib/auth/token-store";
import type { MeResponse, Meal, TodayMeals } from "@/types/api";

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export type Route = (body: unknown) => Response;

/** Stub fetch by "METHOD /path" (path without /api/v1). Returns the mock for call assertions. */
export function mockApi(routes: Record<string, Route>) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const key = `${init?.method ?? "GET"} ${url.pathname.replace("/api/v1", "")}`;
      const route = routes[key];
      if (!route) return json(404, { code: "NOT_FOUND" });
      return route(init?.body ? JSON.parse(String(init.body)) : undefined);
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export const calls = (fetchMock: ReturnType<typeof mockApi>, key: string) =>
  fetchMock.mock.calls.filter(([input, init]) => {
    const url = new URL(String(input));
    return (
      `${init?.method ?? "GET"} ${url.pathname.replace("/api/v1", "")}` === key
    );
  }).length;

export const me = (over: Partial<MeResponse> = {}): MeResponse => ({
  id: "u1",
  enrollId: "1042",
  name: "Zara Sultana",
  email: "zara@neoscoder.com",
  role: "EMPLOYEE",
  mustChangePassword: false,
  pollingInterval: 60_000,
  ...over,
});

const person = (enrollId: string, name: string) => ({ enrollId, name });
export const meal = (over: Partial<Meal> & { ownerId?: string } = {}): Meal => {
  const { ownerId = "1011", ...rest } = over;
  const owner = person(ownerId, `Owner ${ownerId}`);
  return {
    id: `m-${ownerId}`,
    mealDate: "2026-11-30",
    status: "AVAILABLE",
    createdAt: "2026-11-30T04:05:00Z",
    owner,
    createdBy: owner,
    booking: null,
    ...rest,
  };
};

export const todayMeals = (over: Partial<TodayMeals> = {}): TodayMeals => ({
  date: "2026-11-30",
  listingDeadline: "13:45",
  cancellationDeadline: "12:00",
  listingOpen: true,
  cancellationOpen: true,
  counts: { shared: 0, available: 0, booked: 0 },
  meals: [],
  ...over,
});

/**
 * Render inside real providers as a signed-in user. The session is restored via
 * GET /auth/me, so include that route in mockApi().
 */
export function renderSignedIn(ui: React.ReactNode) {
  tokenStore.setTokens({ accessToken: "a", refreshToken: "r" }, true);
  return render(
    <Providers>
      <RequireAuth>{ui}</RequireAuth>
    </Providers>,
  );
}
