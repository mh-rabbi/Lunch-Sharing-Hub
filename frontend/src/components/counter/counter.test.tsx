import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Providers } from "@/app/providers";
import { json, mockApi } from "@/test/utils";
import { CounterBoard } from "./CounterBoard";

let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/counter",
  useSearchParams: () => new URLSearchParams(search),
}));

afterEach(() => {
  search = "";
  vi.unstubAllGlobals();
});

const settings = () =>
  json(200, {
    mealListingDeadline: "13:45",
    bookingCancellationDeadline: "12:00",
    timezone: "Asia/Dhaka",
    dashboardPollingInterval: 60_000,
  });

const board = {
  date: "2026-12-01",
  counts: { shared: 2, available: 1, booked: 1 },
  meals: [
    {
      ownerEnrollId: "1011",
      ownerName: "Mehedi Hasan",
      bookerEnrollId: "1032",
      bookerName: "Imran Hossain",
      status: "BOOKED",
    },
    {
      ownerEnrollId: "1025",
      ownerName: "Nusrat Jahan",
      bookerEnrollId: null,
      bookerName: null,
      status: "AVAILABLE",
    },
  ],
};

describe("CounterBoard", () => {
  it("shows the invalid screen without a key and never calls the API", () => {
    const fetchMock = mockApi({ "GET /settings": settings });
    render(<CounterBoard />, { wrapper: Providers });
    expect(
      screen.getByRole("heading", { name: "This counter link isn't valid" }),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([u]) => String(u).includes("/counter/")),
    ).toBe(false);
  });

  it("sends the key as a header (not in the URL) and lists meals by owner ID", async () => {
    search = "key=secret-key";
    const fetchMock = mockApi({
      "GET /settings": settings,
      "GET /counter/today": () => json(200, board),
    });
    render(<CounterBoard />, { wrapper: Providers });

    await screen.findByText("Mehedi Hasan");
    const body = screen.getAllByRole("row").slice(1);
    expect(within(body[0]).getByText("1011")).toBeInTheDocument();
    expect(within(body[0]).getByText("Booked")).toBeInTheDocument();
    expect(within(body[1]).getByText("Available")).toBeInTheDocument();
    expect(within(body[1]).getAllByText("—")).toHaveLength(2);
    expect(screen.getByText("1 to serve · 1 unclaimed")).toBeInTheDocument();

    const call = fetchMock.mock.calls.find(([u]) =>
      String(u).includes("/counter/today"),
    )!;
    expect(String(call[0])).not.toContain("secret-key");
    expect((call[1]?.headers as Record<string, string>)["x-counter-key"]).toBe(
      "secret-key",
    );
    expect(
      (call[1]?.headers as Record<string, string>).Authorization,
    ).toBeUndefined();
  });

  it("shows the invalid screen for a wrong key", async () => {
    search = "key=wrong";
    mockApi({
      "GET /settings": settings,
      "GET /counter/today": () => json(401, { code: "INVALID_COUNTER_KEY" }),
    });
    render(<CounterBoard />, { wrapper: Providers });
    expect(
      await screen.findByRole("heading", {
        name: "This counter link isn't valid",
      }),
    ).toBeInTheDocument();
  });

  it("has an empty state", async () => {
    search = "key=k";
    mockApi({
      "GET /settings": settings,
      "GET /counter/today": () =>
        json(200, {
          ...board,
          meals: [],
          counts: { shared: 0, available: 0, booked: 0 },
        }),
    });
    render(<CounterBoard />, { wrapper: Providers });
    expect(
      await screen.findByText("No meals shared today yet."),
    ).toBeInTheDocument();
  });
});
