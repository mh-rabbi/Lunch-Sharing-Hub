import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSlow, SLOW_MS, subscribeSlow, trackRequest } from "./slow";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
};

describe("slow request tracker", () => {
  it("flags a request pending longer than 3 s and clears when it settles", async () => {
    const changes: boolean[] = [];
    const unsub = subscribeSlow(() => changes.push(isSlow()));
    const d = deferred();
    const tracked = trackRequest(d.promise);

    await vi.advanceTimersByTimeAsync(SLOW_MS - 600);
    expect(isSlow()).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(isSlow()).toBe(true);

    d.resolve();
    await tracked;
    expect(isSlow()).toBe(false);
    expect(changes).toEqual([true, false]);
    unsub();
  });

  it("does not flag overlapping quick requests", async () => {
    for (let i = 0; i < 8; i++) {
      const d = deferred();
      const t = trackRequest(d.promise);
      await vi.advanceTimersByTimeAsync(800);
      d.resolve();
      await t;
    }
    expect(isSlow()).toBe(false);
  });

  it("passes results and errors through unchanged", async () => {
    await expect(trackRequest(Promise.resolve(42))).resolves.toBe(42);
    await expect(trackRequest(Promise.reject(new Error("x")))).rejects.toThrow(
      "x",
    );
  });
});
