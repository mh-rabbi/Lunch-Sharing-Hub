import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Providers } from "@/app/providers";
import { tokenStore } from "@/lib/auth/token-store";
import type { MeResponse } from "@/types/api";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { LoginForm } from "./LoginForm";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/",
}));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const user = (over: Partial<MeResponse> = {}): MeResponse => ({
  id: "u1",
  enrollId: "1042",
  name: "Zara Sultana",
  email: "zara@neoscoder.com",
  role: "EMPLOYEE",
  mustChangePassword: false,
  pollingInterval: 5000,
  ...over,
});

type Route = (body: unknown) => Response;
function mockApi(routes: Record<string, Route>) {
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

const settings = () =>
  json(200, {
    mealListingDeadline: "13:45",
    bookingCancellationDeadline: "12:00",
    timezone: "Asia/Dhaka",
    dashboardPollingInterval: 5000,
  });
const tokens = { accessToken: "a", refreshToken: "r" };

beforeEach(() => replace.mockReset());
afterEach(() => {
  tokenStore.clear();
  vi.unstubAllGlobals();
});

describe("LoginForm", () => {
  it("validates empty fields without calling the API", async () => {
    const fetchMock = mockApi({ "GET /settings": settings });
    render(<LoginForm />, { wrapper: Providers });
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText("Enter your Enroll ID."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([u]) => String(u).includes("/auth/login")),
    ).toBe(false);
  });

  it("shows one generic message for wrong credentials", async () => {
    mockApi({
      "GET /settings": settings,
      "POST /auth/login": () =>
        json(401, { code: "INVALID_CREDENTIALS", message: "secret detail" }),
    });
    render(<LoginForm />, { wrapper: Providers });
    await userEvent.type(screen.getByLabelText("Enroll ID"), "1042");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText("Enroll ID or password is incorrect."),
    ).toBeInTheDocument();
    expect(screen.queryByText("secret detail")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("routes a first-login user to change password and keeps the session per tab", async () => {
    let sent: unknown;
    mockApi({
      "GET /settings": settings,
      "POST /auth/login": (body) => {
        sent = body;
        return json(200, {
          ...tokens,
          user: user({ mustChangePassword: true }),
        });
      },
      "GET /auth/me": () => json(200, user({ mustChangePassword: true })),
    });
    render(<LoginForm />, { wrapper: Providers });
    await userEvent.type(screen.getByLabelText("Enroll ID"), " 1042 ");
    await userEvent.type(screen.getByLabelText("Password"), "Lsh@1234");
    await userEvent.click(screen.getByLabelText(/Keep me signed in/)); // uncheck
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/change-password"),
    );
    expect(sent).toEqual({ enrollId: "1042", password: "Lsh@1234" });
    expect(window.sessionStorage.getItem("lunchshare.refresh")).toBe("r");
    expect(window.localStorage.getItem("lunchshare.refresh")).toBeNull();
  });

  it("routes admins to /admin", async () => {
    mockApi({
      "GET /settings": settings,
      "POST /auth/login": () =>
        json(200, { ...tokens, user: user({ role: "ADMIN" }) }),
      "GET /auth/me": () => json(200, user({ role: "ADMIN" })),
    });
    render(<LoginForm />, { wrapper: Providers });
    await userEvent.type(screen.getByLabelText("Enroll ID"), "1000");
    await userEvent.type(screen.getByLabelText("Password"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin"));
  });
});

describe("ChangePasswordForm", () => {
  it("shows strength and catches a mismatch before sending", async () => {
    const fetchMock = mockApi({});
    render(<ChangePasswordForm submitLabel="Save" onDone={vi.fn()} />, {
      wrapper: Providers,
    });
    expect(screen.getByText(/8–64 characters/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("New password"), "N3w@Pass");
    expect(screen.getByText("Strong")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Current password"), "old");
    await userEvent.type(
      screen.getByLabelText("Confirm new password"),
      "N3w@Pas",
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Passwords don't match."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("puts INVALID_CURRENT_PASSWORD under the current field", async () => {
    mockApi({
      "GET /auth/me": () => json(200, user({ mustChangePassword: true })),
      "PATCH /auth/change-password": () =>
        json(400, { code: "INVALID_CURRENT_PASSWORD" }),
    });
    render(<ChangePasswordForm submitLabel="Save" onDone={vi.fn()} />, {
      wrapper: Providers,
    });
    await userEvent.type(screen.getByLabelText("Current password"), "nope");
    await userEvent.type(screen.getByLabelText("New password"), "N3w@Pass");
    await userEvent.type(
      screen.getByLabelText("Confirm new password"),
      "N3w@Pass",
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Current password is incorrect."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("replaces tokens and reports the updated user on success", async () => {
    tokenStore.setTokens({ accessToken: "old", refreshToken: "old-r" }, true);
    mockApi({
      "GET /auth/me": () => json(200, user({ mustChangePassword: true })),
      "PATCH /auth/change-password": () =>
        json(200, { accessToken: "new", refreshToken: "new-r", user: user() }),
    });
    const onDone = vi.fn();
    render(<ChangePasswordForm submitLabel="Save" onDone={onDone} />, {
      wrapper: Providers,
    });
    await userEvent.type(screen.getByLabelText("Current password"), "Lsh@1234");
    await userEvent.type(screen.getByLabelText("New password"), "N3w@Pass");
    await userEvent.type(
      screen.getByLabelText("Confirm new password"),
      "N3w@Pass",
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onDone).toHaveBeenCalledWith(
        expect.objectContaining({ mustChangePassword: false }),
      ),
    );
    expect(tokenStore.getAccess()).toBe("new");
    expect(window.localStorage.getItem("lunchshare.refresh")).toBe("new-r");
  });
});
