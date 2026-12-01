import { render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MealTicket } from "./brand/MealTicket";
import { Calendar } from "./calendar/Calendar";
import { activeHref, ADMIN_NAV, EMPLOYEE_NAV } from "./shell/nav";
import { Button } from "./ui/Button";
import { Field, Input, PasswordInput } from "./ui/Field";
import { Modal } from "./ui/Modal";
import type { CalendarDay } from "@/types/api";

const owner = { enrollId: "1011", name: "Mehedi Hasan" };

describe("MealTicket", () => {
  it("shows owner ID, name, listed time and status badge", () => {
    render(
      <MealTicket
        owner={owner}
        status="AVAILABLE"
        listedAt="2026-11-30T04:05:00Z"
      />,
    );
    expect(screen.getByText("1011")).toBeInTheDocument();
    expect(screen.getByText("Mehedi Hasan")).toBeInTheDocument();
    expect(screen.getByText("Listed 10:05 AM")).toBeInTheDocument(); // Dhaka
    expect(screen.getByText("Available")).toBeInTheDocument();
  });

  it("shows the booker line for booked meals", () => {
    render(
      <MealTicket
        owner={owner}
        status="BOOKED"
        booker={{ enrollId: "1032", name: "Imran Hossain" }}
      />,
    );
    expect(screen.getByText("1032")).toBeInTheDocument();
    expect(screen.getByText(/Imran Hossain/)).toBeInTheDocument();
    expect(screen.getByText("Booked")).toBeInTheDocument();
  });

  it("puts the action in place of the badge; badge={null} hides it", () => {
    const { rerender } = render(
      <MealTicket
        owner={owner}
        status="AVAILABLE"
        action={<Button>Book</Button>}
      />,
    );
    expect(screen.getByRole("button", { name: "Book" })).toBeInTheDocument();
    expect(screen.queryByText("Available")).not.toBeInTheDocument();
    rerender(
      <MealTicket
        owner={owner}
        status="BOOKED"
        badge={null}
        label="Collect for"
      />,
    );
    expect(screen.getByText("Collect for")).toBeInTheDocument();
    expect(screen.queryByText("Booked")).not.toBeInTheDocument();
  });
});

describe("Calendar", () => {
  const days: CalendarDay[] = [
    {
      date: "2026-11-02",
      shared: 3,
      booked: 2,
      available: 1,
      cancelled: 1,
      hasShared: true,
      hasBooked: true,
    },
  ];

  it("labels days with counts and selects on click", async () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        month="2026-11"
        days={days}
        today="2026-11-30"
        selected="2026-11-02"
        onSelect={onSelect}
      />,
    );
    const day = screen.getByRole("button", {
      name: "2026-11-02: 3 shared, 2 booked, 1 cancelled",
    });
    expect(day).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^2026-11-30/ })).toHaveAttribute(
      "aria-current",
      "date",
    );
    expect(screen.getAllByRole("button", { name: /^2026-11-/ })).toHaveLength(
      30,
    );
    await userEvent.click(screen.getByRole("button", { name: /^2026-11-15/ }));
    expect(onSelect).toHaveBeenCalledWith("2026-11-15");
  });

  it("navigates months", async () => {
    const onMonthChange = vi.fn();
    render(
      <Calendar month="2026-12" days={[]} onMonthChange={onMonthChange} />,
    );
    expect(screen.getByText("December 2026")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(onMonthChange).toHaveBeenCalledWith("2027-01");
    await userEvent.click(
      screen.getByRole("button", { name: "Previous month" }),
    );
    expect(onMonthChange).toHaveBeenCalledWith("2026-11");
  });
});

describe("Field", () => {
  it("links label, error and control", () => {
    render(
      <Field label="Enroll ID" error="Enter your Enroll ID.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Enroll ID");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter your Enroll ID.");
  });

  it("toggles password visibility with a labelled button", async () => {
    render(
      <Field label="Password">
        <PasswordInput />
      </Field>,
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(
      screen.getByRole("button", { name: "Show password" }),
    );
    expect(input).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Button", () => {
  it("disables while pending", () => {
    render(<Button pending>Signing in…</Button>);
    const btn = screen.getByRole("button", { name: "Signing in…" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });
});

describe("Modal", () => {
  it("renders an accessible dialog and closes on Escape", async () => {
    const onOpenChange = vi.fn();
    render(
      <Modal
        open
        onOpenChange={onOpenChange}
        title="Cancel booking"
        description="Returns it."
      >
        <button>Keep booking</button>
      </Modal>,
    );
    expect(
      screen.getByRole("dialog", { name: "Cancel booking" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("Modal focus return", () => {
  it("returns focus to the button that opened it (no Dialog.Trigger)", async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open dialog</button>
          <Modal open={open} onOpenChange={setOpen} title="Dialog">
            <input aria-label="Inside" />
          </Modal>
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Open dialog" });
    await userEvent.click(opener);
    expect(screen.getByRole("dialog")).toContainElement(
      document.activeElement as HTMLElement,
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

describe("activeHref", () => {
  it("picks the most specific item and handles trailing slashes", () => {
    expect(activeHref("/admin/", ADMIN_NAV)).toBe("/admin");
    expect(activeHref("/admin/employees/import/", ADMIN_NAV)).toBe(
      "/admin/employees/import",
    );
    expect(activeHref("/admin/employees", ADMIN_NAV)).toBe("/admin/employees");
    expect(activeHref("/admin/audit-logs", ADMIN_NAV)).toBe("/admin/reports");
    expect(activeHref("/meal/", EMPLOYEE_NAV)).toBe("/meals");
    expect(activeHref("/my-bookings", EMPLOYEE_NAV)).toBe("/my-bookings");
  });
});
