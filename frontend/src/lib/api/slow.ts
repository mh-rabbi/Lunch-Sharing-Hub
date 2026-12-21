// Tracks in-flight API requests so the UI can say "Waking up the server…" when
// any single request has been pending longer than SLOW_MS (Render free-tier
// cold starts take 30–60 s). Per-request start times, so overlapping quick
// polls never look slow.

export const SLOW_MS = 3000;

const started = new Map<number, number>();
const listeners = new Set<() => void>();
let nextId = 0;
let slow = false;
let ticker: ReturnType<typeof setInterval> | null = null;

function update() {
  const now = Date.now();
  let next = false;
  for (const t of started.values()) if (now - t >= SLOW_MS) next = true;
  if (next !== slow) {
    slow = next;
    listeners.forEach((l) => l());
  }
  if (started.size === 0 && ticker) {
    clearInterval(ticker);
    ticker = null;
  }
}

/** Wrap a request promise; resolves/rejects exactly like the original. */
export function trackRequest<T>(promise: Promise<T>): Promise<T> {
  const id = nextId++;
  started.set(id, Date.now());
  ticker ??= setInterval(update, 500);
  return promise.finally(() => {
    started.delete(id);
    update();
  });
}

export const isSlow = () => slow;

export function subscribeSlow(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
