"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { MeResponse, Role } from "@/types/api";
import { homeFor, useAuth } from "./AuthProvider";

interface GuardProps {
  children: React.ReactNode;
  /** Only this role may enter (admins also pass EMPLOYEE routes). */
  role?: Role;
  /** Allow users who still must change their password (change-password page only). */
  allowPasswordChange?: boolean;
}

/** Returns where to send the user, or null when they may stay. */
export function guardRedirect(
  status: "loading" | "authenticated" | "anonymous",
  user: MeResponse | null,
  { role, allowPasswordChange = false }: Omit<GuardProps, "children">,
): string | null {
  if (status === "loading") return null;
  if (status === "anonymous" || !user) return "/login";
  if (user.mustChangePassword && !allowPasswordChange)
    return "/change-password";
  if (role === "ADMIN" && user.role !== "ADMIN") return homeFor(user);
  return null;
}

/** Client-side route guard (static export has no middleware). */
export function RequireAuth({ children, ...rules }: GuardProps) {
  const { status, user } = useAuth();
  const router = useRouter();
  const target = guardRedirect(status, user, rules);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  if (status === "loading" || target) {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <span className="sr-only">Loading…</span>
        <div className="h-3 w-40 skeleton" />
      </div>
    );
  }
  return <>{children}</>;
}
