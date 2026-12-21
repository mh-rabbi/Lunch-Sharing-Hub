import { describe, expect, it } from "vitest";
import { ApiError } from "./api/client";
import { filenameFrom } from "./api/download";
import { errorMessage } from "./api/errors";
import { guardRedirect } from "./auth/guards";
import {
  formatDateOnly,
  formatDateTime,
  formatHHmm,
  formatMonth,
  formatTime,
  greeting,
  shiftMonth,
  weekdayOf,
} from "./time";
import {
  cancelReasonSchema,
  changePasswordSchema,
  employeeSchema,
  passwordStrength,
} from "./validation";
import type { MeResponse } from "@/types/api";

describe("errorMessage", () => {
  it("maps known codes and never shows the server message", () => {
    expect(
      errorMessage(
        new ApiError(409, "MEAL_NOT_AVAILABLE", ["raw server text"]),
      ),
    ).toBe("Someone booked it first.");
    expect(errorMessage(new ApiError(401, "INVALID_CREDENTIALS"))).toBe(
      "Enroll ID or password is incorrect.",
    );
  });
  it("falls back for unknown codes and non-API errors", () => {
    expect(errorMessage(new ApiError(418, "TEAPOT"))).toBe(
      "Something went wrong. Try again.",
    );
    expect(errorMessage(new Error("boom"))).toBe(
      "Something went wrong. Try again.",
    );
  });
});

describe("time (Asia/Dhaka)", () => {
  // 05:20 UTC = 11:20 Dhaka; 20:30 UTC = 02:30 next day Dhaka
  it("formats timestamps in Dhaka time", () => {
    expect(formatTime("2026-11-30T05:20:00Z")).toBe("11:20 AM");
    expect(formatDateTime("2026-11-30T05:20:00Z")).toBe("30 Nov, 11:20 AM");
    expect(formatDateTime("2026-11-30T20:30:00Z")).toBe("1 Dec, 2:30 AM");
  });
  it("formats date-only strings without timezone shift", () => {
    expect(formatDateOnly("2026-11-30", "long")).toBe(
      "Monday, 30 November 2026",
    );
    expect(formatDateOnly("2026-11-01")).toBe("1 Nov 2026");
    expect(weekdayOf("2026-11-01")).toBe(0);
  });
  it("formats deadlines and months", () => {
    expect(formatHHmm("13:45")).toBe("1:45 PM");
    expect(formatHHmm("12:00")).toBe("12:00 PM");
    expect(formatHHmm("00:05")).toBe("12:05 AM");
    expect(formatMonth("2026-11")).toBe("November 2026");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
  it("greets by Dhaka hour", () => {
    expect(greeting(new Date("2026-11-30T03:00:00Z"))).toBe("Good morning"); // 09:00
    expect(greeting(new Date("2026-11-30T08:00:00Z"))).toBe("Good afternoon"); // 14:00
    expect(greeting(new Date("2026-11-30T13:00:00Z"))).toBe("Good evening"); // 19:00
  });
});

describe("validation", () => {
  it("scores password strength 0–4", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("abcdefgh")).toBe(1);
    expect(passwordStrength("N3w@Pass")).toBe(4);
  });
  it("requires matching, strong new passwords", () => {
    const bad = changePasswordSchema.safeParse({
      currentPassword: "x",
      newPassword: "N3w@Pass",
      confirmPassword: "N3w@Pas",
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]).toMatchObject({
      path: ["confirmPassword"],
      message: "Passwords don't match.",
    });
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "x",
        newPassword: "weakpass",
        confirmPassword: "weakpass",
      }).success,
    ).toBe(false);
  });
  it("normalises employee input", () => {
    const r = employeeSchema.parse({
      name: " A ",
      email: " A@Neoscoder.com ",
      enrollId: "1025",
    });
    expect(r).toEqual({
      name: "A",
      email: "a@neoscoder.com",
      enrollId: "1025",
    });
    expect(
      employeeSchema.safeParse({ name: "A", email: "bad@", enrollId: "1 2" })
        .success,
    ).toBe(false);
  });
  it("needs a 3+ character cancel reason", () => {
    expect(
      cancelReasonSchema.safeParse({ reason: "  ab " }).error?.issues[0]
        .message,
    ).toBe("Enter at least 3 characters.");
  });
});

describe("guardRedirect", () => {
  const user = (over: Partial<MeResponse> = {}): MeResponse => ({
    id: "1",
    enrollId: "1018",
    name: "R",
    email: "r@x.com",
    role: "EMPLOYEE",
    mustChangePassword: false,
    pollingInterval: 5000,
    ...over,
  });
  it("waits while loading and sends anonymous users to sign in", () => {
    expect(guardRedirect("loading", null, {})).toBeNull();
    expect(guardRedirect("anonymous", null, {})).toBe("/login");
  });
  it("forces the password change before anything else", () => {
    expect(
      guardRedirect("authenticated", user({ mustChangePassword: true }), {}),
    ).toBe("/change-password");
    expect(
      guardRedirect("authenticated", user({ mustChangePassword: true }), {
        allowPasswordChange: true,
      }),
    ).toBeNull();
  });
  it("keeps employees out of admin routes, lets admins into both", () => {
    expect(guardRedirect("authenticated", user(), { role: "ADMIN" })).toBe(
      "/dashboard",
    );
    expect(
      guardRedirect("authenticated", user({ role: "ADMIN" }), {
        role: "ADMIN",
      }),
    ).toBeNull();
    expect(
      guardRedirect("authenticated", user({ role: "ADMIN" }), {}),
    ).toBeNull();
  });
});

describe("filenameFrom", () => {
  it("reads Content-Disposition", () => {
    expect(
      filenameFrom(
        'attachment; filename="lunchshare-daily-2026-11-30.csv"',
        "f",
      ),
    ).toBe("lunchshare-daily-2026-11-30.csv");
    expect(filenameFrom(null, "fallback.csv")).toBe("fallback.csv");
  });
});
