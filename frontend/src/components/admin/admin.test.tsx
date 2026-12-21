import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmployeesPage from "@/app/(admin)/admin/employees/page";
import BulkUploadPage from "@/app/(admin)/admin/employees/import/page";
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
import type { Booking, Employee } from "@/types/api";
import { CancelBookingDialog } from "./CancelBookingDialog";
import { checkImportFile } from "./DropZone";
import { EmployeePicker } from "./EmployeePicker";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/admin",
}));

afterEach(() => {
  tokenStore.clear();
  vi.unstubAllGlobals();
});

const admin = me({
  id: "admin-1",
  enrollId: "1000",
  name: "System Admin",
  role: "ADMIN",
});
const meRoute = { "GET /auth/me": () => json(200, admin) };
const employee = (over: Partial<Employee> = {}): Employee => ({
  id: "e1",
  enrollId: "1011",
  name: "Mehedi Hasan",
  email: "mehedi@neoscoder.com",
  role: "EMPLOYEE",
  isActive: true,
  mustChangePassword: false,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  ...over,
});
const page = <T,>(data: T[]) =>
  json(200, { data, total: data.length, page: 1, limit: 20 });

describe("Employees page", () => {
  it("lists employees, marks admins, and never offers to deactivate yourself", async () => {
    mockApi({
      ...meRoute,
      "GET /admin/employees": () =>
        page([
          employee({
            id: "admin-1",
            enrollId: "1000",
            name: "System Admin",
            role: "ADMIN",
          }),
          employee(),
        ]),
    });
    renderSignedIn(<EmployeesPage />);
    expect(await screen.findByText("Mehedi Hasan")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("This is you")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Deactivate" })).toHaveLength(
      1,
    );
    expect(screen.getByText(/Passwords are never shown/)).toBeInTheDocument();
  });

  it("shows a duplicate Enroll ID on the field when adding", async () => {
    mockApi({
      ...meRoute,
      "GET /admin/employees": () => page([]),
      "POST /admin/employees": () => json(409, { code: "DUPLICATE_ENROLL_ID" }),
    });
    renderSignedIn(<EmployeesPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add employee" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Add employee" });
    expect(
      within(dialog).queryByLabelText(/password/i),
    ).not.toBeInTheDocument();
    await userEvent.type(
      within(dialog).getByLabelText("Employee name"),
      "New Person",
    );
    await userEvent.type(
      within(dialog).getByLabelText("Email"),
      "new@neoscoder.com",
    );
    await userEvent.type(within(dialog).getByLabelText("Enroll ID"), "1011");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create employee" }),
    );
    expect(
      await within(dialog).findByText("This Enroll ID is already in use."),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Enroll ID")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("confirms before deactivating", async () => {
    let sent: unknown;
    mockApi({
      ...meRoute,
      "GET /admin/employees": () => page([employee()]),
      "PATCH /admin/employees/e1/status": (body) => {
        sent = body;
        return json(200, employee({ isActive: false }));
      },
    });
    renderSignedIn(<EmployeesPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Deactivate" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Deactivate employee?" });
    expect(dialog).toHaveTextContent("signed out right away");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Deactivate" }),
    );
    expect(
      await screen.findByText("Employee deactivated and signed out."),
    ).toBeInTheDocument();
    expect(sent).toEqual({ isActive: false });
  });
});

describe("CancelBookingDialog", () => {
  const booking: Booking = {
    id: "b1",
    status: "CONFIRMED",
    mealDate: "2026-11-30",
    bookedAt: "2026-11-30T05:00:00Z",
    cancelledAt: null,
    cancelledByAdmin: false,
    cancelReason: null,
    bookedBy: { enrollId: "1032", name: "Imran Hossain" },
    meal: {
      id: "m1",
      status: "BOOKED",
      owner: { enrollId: "1011", name: "Mehedi" },
    },
    cancellable: false,
  };

  it("requires a reason of at least 3 characters, then sends it", async () => {
    let sent: unknown;
    const fetchMock = mockApi({
      ...meRoute,
      "POST /admin/bookings/b1/cancel": (body) => {
        sent = body;
        return json(200, { ...booking, status: "CANCELLED" });
      },
    });
    const onClose = vi.fn();
    renderSignedIn(<CancelBookingDialog booking={booking} onClose={onClose} />);
    const dialog = await screen.findByRole("dialog", {
      name: "Cancel booking",
    });
    await userEvent.type(
      within(dialog).getByLabelText("Reason (required)"),
      "no",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel booking" }),
    );
    expect(
      await within(dialog).findByText("Enter at least 3 characters."),
    ).toBeInTheDocument();
    expect(calls(fetchMock, "POST /admin/bookings/b1/cancel")).toBe(0);
    await userEvent.type(
      within(dialog).getByLabelText("Reason (required)"),
      "t well",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel booking" }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual({ reason: "not well" });
  });
});

describe("EmployeePicker", () => {
  it("lists for an active employee after confirming; marks who already shared", async () => {
    let sent: unknown;
    mockApi({
      ...meRoute,
      "GET /admin/employees": () =>
        page([
          employee(),
          employee({ id: "e2", enrollId: "1007", name: "Sadia Islam" }),
        ]),
      "POST /admin/meals/share": (body) => {
        sent = body;
        return json(201, meal());
      },
    });
    renderSignedIn(
      <EmployeePicker
        today={todayMeals({ meals: [meal({ ownerId: "1007" })] })}
      />,
    );
    await userEvent.type(await screen.findByLabelText("Find employee"), "1");
    expect(await screen.findByText("Already shared today")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "List meal" }));
    const dialog = screen.getByRole("dialog", { name: "List this meal?" });
    expect(dialog).toHaveTextContent("They stay the owner");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "List meal" }),
    );
    expect(
      await screen.findByText(
        "Meal listed for 1011. You are recorded as lister.",
      ),
    ).toBeInTheDocument();
    expect(sent).toEqual({ ownerId: "e1" });
  });

  it("disables listing after the deadline and says why", async () => {
    mockApi({ ...meRoute, "GET /admin/employees": () => page([employee()]) });
    renderSignedIn(
      <EmployeePicker today={todayMeals({ listingOpen: false })} />,
    );
    expect(
      await screen.findByText(/Listing closed at 1:45 PM/),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Find employee"), "meh");
    expect(
      await screen.findByRole("button", { name: "List meal" }),
    ).toBeDisabled();
  });
});

describe("Bulk upload", () => {
  it("pre-checks file type and size", () => {
    expect(checkImportFile(new File(["x"], "people.pdf"))).toBe(
      "Choose a CSV or XLSX file.",
    );
    expect(
      checkImportFile(new File([new Uint8Array(1024 * 1024 + 1)], "big.csv")),
    ).toBe("This file is larger than 1 MB.");
    expect(checkImportFile(new File(["a"], "ok.XLSX"))).toBeNull();
  });

  it("previews with a dry run, then imports the valid rows", async () => {
    const dryRuns: string[] = [];
    const preview = {
      dryRun: true,
      fileName: "team.csv",
      totalRows: 2,
      validRows: 1,
      importedRows: 0,
      failedRows: 1,
      duplicateRows: 1,
      rows: [
        {
          row: 2,
          name: "Hana",
          email: "hana@x.com",
          enrollId: "1050",
          valid: true,
          errors: [],
        },
        {
          row: 3,
          name: "Dup",
          email: "dup@x.com",
          enrollId: "1011",
          valid: false,
          errors: [
            {
              field: "enrollId",
              message: "Enroll ID already exists",
              duplicate: true,
            },
          ],
        },
      ],
    };
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        const path = url.pathname.replace("/api/v1", "");
        if (path === "/auth/me") return json(200, admin);
        if (path === "/admin/employees/imports") return json(200, []);
        if (
          path === "/admin/employees/bulk-import" &&
          init?.method === "POST"
        ) {
          const dry = url.searchParams.get("dryRun")!;
          dryRuns.push(dry);
          expect(init.body).toBeInstanceOf(FormData);
          return dry === "true"
            ? json(200, preview)
            : json(200, {
                ...preview,
                dryRun: false,
                importedRows: 1,
                batchId: "batch-1",
              });
        }
        return json(404, { code: "NOT_FOUND" });
      },
    );
    vi.stubGlobal("fetch", fetchMock);
    renderSignedIn(<BulkUploadPage />);

    const input = await screen.findByLabelText(/Drag a file here/);
    await userEvent.upload(
      input,
      new File(["Employee Name,Email,Enroll"], "team.csv", {
        type: "text/csv",
      }),
    );
    expect(
      await screen.findByText("Enroll ID already exists"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Failed rows won't block valid ones."),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Import 1 valid row" }),
    );
    expect(await screen.findByText("1 employee imported")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download error report" }),
    ).toBeInTheDocument();
    expect(dryRuns).toEqual(["true", "false"]);
  });
});
