import { tokenStore } from "@/lib/auth/token-store";
import type { Tokens } from "@/types/api";
import { trackRequest } from "./slow";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1"
).replace(/\/$/, "");

/** Every failed request throws this. Branch UI on `code`, never on `messages`. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public messages: string[] = [],
  ) {
    super(messages[0] ?? code);
    this.name = "ApiError";
  }
}

export const isApiError = (e: unknown, code?: string): e is ApiError =>
  e instanceof ApiError && (code === undefined || e.code === code);

// ---- auth event hooks (set by AuthProvider; keeps routing out of lib) ----
type Handlers = {
  onSessionExpired: () => void;
  onPasswordChangeRequired: () => void;
};
let handlers: Handlers = {
  onSessionExpired: () => {},
  onPasswordChangeRequired: () => {},
};
export function setAuthHandlers(h: Handlers) {
  handlers = h;
}

// ---- request ----
type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown; // plain object → JSON; FormData sent as-is
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  /** false = no Bearer token, no refresh (login, refresh, counter). */
  auth?: boolean;
  signal?: AbortSignal;
}

export function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "")
      url.searchParams.set(k, String(v));
  }
  return url.toString();
}

const REFRESHABLE = new Set(["UNAUTHORIZED", "SESSION_EXPIRED"]);

async function toApiError(res: Response): Promise<ApiError> {
  let code = `HTTP_${res.status}`;
  let messages: string[] = [];
  try {
    const body = (await res.json()) as {
      code?: string;
      message?: string | string[];
    };
    if (body.code) code = body.code;
    if (body.message)
      messages = Array.isArray(body.message) ? body.message : [body.message];
  } catch {
    // non-JSON error body
  }
  return new ApiError(res.status, code, messages);
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { ...opts.headers };
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const token = opts.auth === false ? null : tokenStore.getAccess();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    return await trackRequest(
      fetch(buildUrl(path, opts.query), {
        method: opts.method ?? "GET",
        headers,
        body,
        signal: opts.signal,
      }),
    );
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK_ERROR");
  }
}

// One refresh at a time: concurrent 401s share the same promise.
let refreshing: Promise<boolean> | null = null;

export function refreshTokens(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = tokenStore.getRefresh();
    if (!refreshToken) return false;
    const res = await send("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
      auth: false,
    });
    if (!res.ok) {
      tokenStore.clear();
      return false;
    }
    tokenStore.setTokens((await res.json()) as Tokens);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Low-level: returns the raw Response (used for file downloads). Throws ApiError if not ok. */
export async function request(
  path: string,
  opts: RequestOptions = {},
): Promise<Response> {
  let res = await send(path, opts);

  if (res.status === 401 && opts.auth !== false) {
    const err = await toApiError(res.clone());
    if (REFRESHABLE.has(err.code)) {
      if (await refreshTokens()) res = await send(path, opts);
      if (res.status === 401) {
        handlers.onSessionExpired();
        throw await toApiError(res);
      }
    }
  }

  if (!res.ok) {
    const err = await toApiError(res);
    if (err.code === "PASSWORD_CHANGE_REQUIRED")
      handlers.onPasswordChangeRequired();
    throw err;
  }
  return res;
}

/** JSON request. Returns undefined for 204 responses. */
export async function api<T>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const res = await request(path, opts);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
