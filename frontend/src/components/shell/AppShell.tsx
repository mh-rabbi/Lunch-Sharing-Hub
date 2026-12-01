"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/cn";
import {
  activeHref,
  ADMIN_NAV,
  EMPLOYEE_NAV,
  TO_ADMIN_APP,
  TO_EMPLOYEE_APP,
} from "./nav";

// Nav config lives here (not in props) so server layouts can render the shell:
// icon components are functions and can't cross the server/client boundary.
const APPS = {
  employee: { items: EMPLOYEE_NAV, crossLink: TO_ADMIN_APP },
  admin: { items: ADMIN_NAV, crossLink: TO_EMPLOYEE_APP },
};

const linkCls =
  "flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-on-dark-muted transition-colors hover:bg-forest-2 hover:text-white";

/**
 * 240px sticky forest sidebar + fluid main (design §6).
 * Below 880px the sidebar becomes a wrapped top nav.
 */
export function AppShell({
  app,
  children,
}: {
  app: keyof typeof APPS;
  children: React.ReactNode;
}) {
  const { items, crossLink } = APPS[app];
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const active = activeHref(pathname, items);
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="grid min-h-dvh md:grid-cols-[240px_1fr]">
      <a
        href="#main"
        className="sr-only z-70 rounded-full bg-lime px-4 py-2 font-bold text-forest focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="flex flex-row flex-wrap gap-1 bg-[linear-gradient(180deg,rgba(15,59,44,.96),rgba(22,82,64,.92))] p-3 text-white md:sticky md:top-0 md:h-dvh md:flex-col md:flex-nowrap md:px-4 md:py-[22px]">
        <Logo href={items[0].href} className="mb-6 hidden px-2 md:flex" />
        <nav aria-label="Main" className="contents">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? "page" : undefined}
              className={cn(
                linkCls,
                active === href && "bg-forest-2 text-white",
              )}
            >
              <Icon aria-hidden className="size-[18px] shrink-0" />
              {label}
            </Link>
          ))}
          {crossLink && isAdmin && (
            <Link href={crossLink.href} className={cn(linkCls, "md:mt-3")}>
              <crossLink.icon aria-hidden className="size-[18px] shrink-0" />
              {crossLink.label}
            </Link>
          )}
        </nav>

        {/* Mobile: sign out sits in the wrapped nav */}
        <button
          type="button"
          onClick={logout}
          className={cn(linkCls, "md:hidden")}
        >
          <LogOut aria-hidden className="size-[18px]" />
          Sign out
        </button>

        {user && (
          <div className="mt-auto hidden rounded-[14px] bg-forest-2 p-3 text-[13px] md:block">
            <b className="block truncate">{user.name}</b>
            <div className="font-mono text-on-dark-muted">
              ID {user.enrollId}
              {isAdmin && " · Admin"}
            </div>
            <button
              type="button"
              onClick={logout}
              className="mt-2 flex min-h-8 items-center gap-2 text-on-dark-muted hover:text-white"
            >
              <LogOut aria-hidden className="size-4" />
              Sign out
            </button>
          </div>
        )}
      </aside>

      <main
        id="main"
        className="min-w-0 px-[clamp(18px,4vw,48px)] pt-8 pb-[90px]"
      >
        {children}
      </main>
    </div>
  );
}
