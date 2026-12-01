import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "@/lib/auth/token-store";
import {
  calls,
  json,
  me,
  meal,
  mockApi,
  renderSignedIn,
  todayMeals,
} from "@/test/utils";
import type { Booking } from "@/types/api";
import { AvailableList } from "./AvailableList";
import { BookingCard } from "./BookingCard";
import { ShareCard } from "./ShareCard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/dashboard",
}));

afterEach(() => {
  tokenStore.clear();
  vi.unstubAllGlobals();
});

const meRoute = { "GET /auth/me": () => json(200, me()) };

describe("ShareCard", () => {
  it("asks for confirmation, then shares", async () => {
    const fetchMock = mockApi({
      ...meRoute,
      "POST /meals/share": () => json(201, meal({ ownerId: "1042" })),
    });
    renderSignedIn(<ShareCard myShare={null} listingOpen deadline="13:45" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Share my meal" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Share your meal?" });
    expect(dialog).toHaveTextContent("can't be withdrawn");
    expect(calls(fetchMock, "POST /meals/share")).toBe(0);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Share my meal" }),
    );
    await waitFor(() => expect(calls(fetchMock, "POST /meals/share")).toBe(1));
    expect(
      await screen.findByText("Meal shared. Colleagues can book it now."),
    ).toBeInTheDocument();
  });

  it("explains why sharing is closed", async () => {
    mockApi(meRoute);
    renderSignedIn(
      <ShareCard myShare={null} listingOpen={false} deadline="13:45" />,
    );
    expect(await screen.findByText("Listing is closed")).toBeInTheDocument();
    expect(
      screen.getByText("Meals can only be shared before 1:45 PM."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Share my meal" }),
    ).toBeDisabled();
  });

  it("shows waiting, then the booker once booked", async () => {
    mockApi(meRoute);
    const shared = meal({ ownerId: "1042" });
    renderSignedIn(<ShareCard myShare={shared} listingOpen deadline="13:45" />);
    expect(await screen.findByText("Waiting for a booker")).toBeInTheDocument();
    expect(screen.getByText(/can't be withdrawn/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /share/i }),
    ).not.toBeInTheDocument();
  });

  it("shows the booker for a booked share", async () => {
    mockApi(meRoute);
    const booked = meal({
      ownerId: "1042",
      status: "BOOKED",
      booking: {
        id: "b1",
        bookedAt: "2026-11-30T05:00:00Z",
        bookedBy: { enrollId: "1032", name: "Imran Hossain" },
      },
    });
    renderSignedIn(<ShareCard myShare={booked} listingOpen deadline="13:45" />);
    expect(await screen.findByText("1032")).toBeInTheDocument();
    expect(
      screen.getByText(/Imran Hossain · booked 11:00 AM/),
    ).toBeInTheDocument();
  });
});

describe("AvailableList", () => {
  it("shows my own meal with a badge instead of Book", async () => {
    mockApi(meRoute);
    renderSignedIn(
      <AvailableList
        today={todayMeals({ meals: [meal({ ownerId: "1042" }), meal()] })}
      />,
    );
    expect(await screen.findByText("Your meal")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /^Book meal of/ }),
    ).toHaveLength(1);
  });

  it("disables Book with a reason once I have booked today", async () => {
    mockApi(meRoute);
    const mine = meal({
      ownerId: "1007",
      status: "BOOKED",
      booking: {
        id: "b",
        bookedAt: "2026-11-30T04:00:00Z",
        bookedBy: { enrollId: "1042", name: "Z" },
      },
    });
    renderSignedIn(
      <AvailableList today={todayMeals({ meals: [meal(), mine] })} />,
    );
    expect(
      await screen.findByText(/You already booked a meal today/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Book meal of 1011/ }),
    ).toBeDisabled();
  });

  it("disables Book after the deadline", async () => {
    mockApi(meRoute);
    renderSignedIn(
      <AvailableList
        today={todayMeals({ listingOpen: false, meals: [meal()] })}
      />,
    );
    expect(
      await screen.findByText("Booking closed at 1:45 PM."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Book meal of 1011/ }),
    ).toBeDisabled();
  });

  it("books and tells me which ID to give the counter", async () => {
    const fetchMock = mockApi({
      ...meRoute,
      "POST /bookings": () => json(201, {}),
      "GET /meals/today": () => json(200, todayMeals()),
    });
    renderSignedIn(<AvailableList today={todayMeals({ meals: [meal()] })} />);
    await userEvent.click(
      await screen.findByRole("button", { name: /^Book meal of 1011/ }),
    );
    expect(
      await screen.findByText("Booked. Tell the counter ID 1011."),
    ).toBeInTheDocument();
    expect(calls(fetchMock, "POST /bookings")).toBe(1);
  });

  it("handles losing a booking race with a clear toast", async () => {
    const fetchMock = mockApi({
      ...meRoute,
      "POST /bookings": () => json(409, { code: "MEAL_NOT_AVAILABLE" }),
      "GET /meals/today": () => json(200, todayMeals()),
    });
    renderSignedIn(<AvailableList today={todayMeals({ meals: [meal()] })} />);
    await userEvent.click(
      await screen.findByRole("button", { name: /^Book meal of 1011/ }),
    );
    expect(
      await screen.findByText("Someone booked it first."),
    ).toBeInTheDocument();
    // Mutations never retry: one request, then the list refetch (onSettled) shows reality.
    expect(calls(fetchMock, "POST /bookings")).toBe(1);
  });

  it("tells the user what to do when nothing is available", async () => {
    mockApi(meRoute);
    const booked = meal({ status: "BOOKED" });
    renderSignedIn(<AvailableList today={todayMeals({ meals: [booked] })} />);
    expect(
      await screen.findByText(
        "All shared meals are booked. Check back before 1:45 PM.",
      ),
    ).toBeInTheDocument();
  });
});

describe("BookingCard", () => {
  const booking = (over: Partial<Booking> = {}): Booking => ({
    id: "b1",
    status: "CONFIRMED",
    mealDate: "2026-11-30",
    bookedAt: "2026-11-30T05:20:00Z",
    cancelledAt: null,
    cancelledByAdmin: false,
    cancelReason: null,
    bookedBy: { enrollId: "1042", name: "Zara" },
    meal: {
      id: "m1",
      status: "BOOKED",
      owner: { enrollId: "1011", name: "Mehedi Hasan" },
    },
    cancellable: true,
    ...over,
  });

  it("shows the owner ID to collect with, and cancels after confirming", async () => {
    const fetchMock = mockApi({
      ...meRoute,
      "POST /bookings/b1/cancel": () =>
        json(200, booking({ status: "CANCELLED" })),
    });
    renderSignedIn(
      <BookingCard booking={booking()} cancellationDeadline="12:00" />,
    );
    expect(await screen.findByText("Collect for")).toBeInTheDocument();
    expect(screen.getByText("1011")).toBeInTheDocument();
    expect(
      screen.getByText("You can cancel until 12:00 PM."),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Cancel booking" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Cancel booking?" });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel booking" }),
    );
    expect(
      await screen.findByText("Booking cancelled. Meal is available again."),
    ).toBeInTheDocument();
    expect(calls(fetchMock, "POST /bookings/b1/cancel")).toBe(1);
  });

  it("explains when cancellation has closed", async () => {
    mockApi(meRoute);
    renderSignedIn(
      <BookingCard
        booking={booking({ cancellable: false })}
        cancellationDeadline="12:00"
      />,
    );
    expect(
      await screen.findByText(
        "Cancellation closed at 12:00 PM. Ask an admin if you can't collect.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" }),
    ).not.toBeInTheDocument();
  });

  it("has an empty state", async () => {
    mockApi(meRoute);
    renderSignedIn(<BookingCard booking={null} cancellationDeadline="12:00" />);
    expect(
      await screen.findByText(/You haven't booked a meal today/),
    ).toBeInTheDocument();
  });
});
