import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "@/lib/auth/token-store";
import { api, ApiError, buildUrl, setAuthHandlers } from "./client";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();
const onSessionExpired = vi.fn();
const onPasswordChangeRequired = vi.fn();

const authHeader = (call: Parameters<typeof fetch>) =>
  (call[1]?.headers as Record<string, string>)?.Authorization;
const path = (call: Parameters<typeof fetch>) =>
  new URL(String(call[0])).pathname;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  setAuthHandlers({ onSessionExpired, onPasswordChangeRequired });
  tokenStore.setTokens(
    { accessToken: "old-access", refreshToken: "refresh-1" },
    true,
  );
});

afterEach(() => {
  fetchMock.mockReset();
  onSessionExpired.mockReset();
  onPasswordChangeRequired.mockReset();
  tokenStore.clear();
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("sends the Bearer token and parses JSON", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await expect(api("/auth/me")).resolves.toEqual({ ok: true });
    expect(authHeader(fetchMock.mock.calls[0])).toBe("Bearer old-access");
  });

  it("omits the token when auth is false", async () => {
    fetchMock.mockResolvedValueOnce(json(200, {}));
    await api("/settings", { auth: false });
    expect(authHeader(fetchMock.mock.calls[0])).toBeUndefined();
  });

  it("returns undefined for 204", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(
      api("/auth/logout", { method: "POST" }),
    ).resolves.toBeUndefined();
  });

  it("throws ApiError with code and message array", async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, {
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: ["a", "b"],
      }),
    );
    const err = await api("/x").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      messages: ["a", "b"],
    });
  });

  it("maps fetch failures to NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(api("/x")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("refreshes once on 401 and retries with the new token", async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { code: "UNAUTHORIZED" }))
      .mockResolvedValueOnce(
        json(200, { accessToken: "new-access", refreshToken: "refresh-2" }),
      )
      .mockResolvedValueOnce(json(200, { ok: 1 }));

    await expect(api("/meals/today")).resolves.toEqual({ ok: 1 });
    expect(path(fetchMock.mock.calls[1])).toBe("/api/v1/auth/refresh");
    expect(authHeader(fetchMock.mock.calls[2])).toBe("Bearer new-access");
    expect(tokenStore.getRefresh()).toBe("refresh-2");
    expect(window.localStorage.getItem("lunchshare.refresh")).toBe("refresh-2");
  });

  it("shares one refresh between concurrent 401s", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const p = new URL(String(input)).pathname;
      if (p.endsWith("/auth/refresh")) {
        await new Promise((r) => setTimeout(r, 10));
        return json(200, {
          accessToken: "new-access",
          refreshToken: "refresh-2",
        });
      }
      const auth = (init?.headers as Record<string, string>)?.Authorization;
      return auth === "Bearer new-access"
        ? json(200, { p })
        : json(401, { code: "UNAUTHORIZED" });
    });

    const results = await Promise.all([api("/a"), api("/b"), api("/c")]);
    expect(results).toEqual([
      { p: "/api/v1/a" },
      { p: "/api/v1/b" },
      { p: "/api/v1/c" },
    ]);
    const refreshCalls = fetchMock.mock.calls.filter((c) =>
      path(c).endsWith("/auth/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("signals session expiry and clears tokens when refresh fails", async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { code: "SESSION_EXPIRED" }))
      .mockResolvedValueOnce(json(401, { code: "INVALID_REFRESH_TOKEN" }));

    await expect(api("/meals/today")).rejects.toMatchObject({
      code: "SESSION_EXPIRED",
    });
    expect(onSessionExpired).toHaveBeenCalledOnce();
    expect(tokenStore.getRefresh()).toBeNull();
    expect(tokenStore.getAccess()).toBeNull();
  });

  it("does not refresh for non-session 401s (e.g. bad counter key)", async () => {
    fetchMock.mockResolvedValueOnce(json(401, { code: "INVALID_COUNTER_KEY" }));
    await expect(api("/counter/today")).rejects.toMatchObject({
      code: "INVALID_COUNTER_KEY",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("signals PASSWORD_CHANGE_REQUIRED", async () => {
    fetchMock.mockResolvedValueOnce(
      json(403, { code: "PASSWORD_CHANGE_REQUIRED" }),
    );
    await expect(api("/meals/today")).rejects.toMatchObject({
      code: "PASSWORD_CHANGE_REQUIRED",
    });
    expect(onPasswordChangeRequired).toHaveBeenCalledOnce();
  });

  it("buildUrl drops empty query values", () => {
    const url = new URL(
      buildUrl("/admin/employees", {
        search: "",
        page: 2,
        isActive: false,
        x: undefined,
      }),
    );
    expect(url.search).toBe("?page=2&isActive=false");
  });
});

describe("token store", () => {
  it("keeps the refresh token in sessionStorage when not remembered", () => {
    tokenStore.setTokens({ accessToken: "a", refreshToken: "r" }, false);
    expect(window.sessionStorage.getItem("lunchshare.refresh")).toBe("r");
    expect(window.localStorage.getItem("lunchshare.refresh")).toBeNull();
    // A later refresh stays in sessionStorage
    tokenStore.setTokens({ accessToken: "a2", refreshToken: "r2" });
    expect(window.sessionStorage.getItem("lunchshare.refresh")).toBe("r2");
    expect(window.localStorage.getItem("lunchshare.refresh")).toBeNull();
  });
});
