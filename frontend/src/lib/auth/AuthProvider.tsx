"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, setAuthHandlers } from "@/lib/api/client";
import type { LoginResponse, MeResponse } from "@/types/api";
import { tokenStore } from "./token-store";

type Status = "loading" | "authenticated" | "anonymous";

interface AuthContextValue {
  status: Status;
  user: MeResponse | null;
  /** Signs in and returns the user (route with `homeFor`). */
  login: (
    enrollId: string,
    password: string,
    remember: boolean,
  ) => Promise<MeResponse>;
  /** Store tokens + user from a LoginResponse (change-password returns one). */
  applyLogin: (res: LoginResponse) => MeResponse;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_POLLING = 5000;

/** Where a user belongs after sign-in or when hitting a page they can't use. */
export function homeFor(
  user: Pick<MeResponse, "role" | "mustChangePassword">,
): string {
  if (user.mustChangePassword) return "/change-password";
  return user.role === "ADMIN" ? "/admin" : "/dashboard";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<MeResponse | null>(null);

  const reset = useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
    setUser(null);
    setStatus("anonymous");
  }, [queryClient]);

  // Wire API client events to routing.
  useEffect(() => {
    setAuthHandlers({
      onSessionExpired: () => {
        reset();
        router.replace("/login");
      },
      onPasswordChangeRequired: () => {
        setUser((u) => (u ? { ...u, mustChangePassword: true } : u));
        router.replace("/change-password");
      },
    });
  }, [reset, router]);

  // Restore the session on load (the client refreshes the access token on 401).
  // Starts as "loading" on server and client alike, so static HTML hydrates cleanly.
  useEffect(() => {
    let cancelled = false;
    const restore = async () =>
      tokenStore.getRefresh() ? api<MeResponse>("/auth/me") : null;
    restore()
      .then((me) => {
        if (cancelled) return;
        if (!me) return setStatus("anonymous");
        setUser(me);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!cancelled) reset();
      });
    return () => {
      cancelled = true;
    };
  }, [reset]);

  const login = useCallback(
    async (enrollId: string, password: string, remember: boolean) => {
      const res = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: { enrollId, password },
        auth: false,
      });
      tokenStore.setTokens(res, remember);
      const me = await api<MeResponse>("/auth/me");
      setUser(me);
      setStatus("authenticated");
      return me;
    },
    [],
  );

  const applyLogin = useCallback(
    (res: LoginResponse) => {
      tokenStore.setTokens(res);
      const next: MeResponse = {
        ...res.user,
        pollingInterval: user?.pollingInterval ?? DEFAULT_POLLING,
      };
      setUser(next);
      setStatus("authenticated");
      return next;
    },
    [user?.pollingInterval],
  );

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Clear locally whatever the server says.
    }
    reset();
    router.replace("/login");
  }, [reset, router]);

  const value = useMemo(
    () => ({ status, user, login, applyLogin, logout }),
    [status, user, login, applyLogin, logout],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** Signed-in user (non-null inside guarded layouts). */
export function useMe(): MeResponse {
  const { user } = useAuth();
  if (!user) throw new Error("useMe used outside a guarded route");
  return user;
}

/** Polling interval in ms from /auth/me (default 5000). */
export function usePollingInterval(): number {
  return useAuth().user?.pollingInterval ?? DEFAULT_POLLING;
}
