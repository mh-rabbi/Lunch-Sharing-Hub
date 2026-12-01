"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { buttonClass } from "@/components/ui/Button";
import { homeFor, useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/cn";

/** Fixed nav: transparent over the hero, glass after 40px of scroll (design §8). */
export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const { status, user } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const link = "hidden min-h-10 items-center font-medium md:flex";

  return (
    <nav
      aria-label="Main"
      className={cn(
        "fixed inset-x-0 top-0 z-20 py-3.5 transition-[background-color,color] duration-300",
        scrolled
          ? "rounded-none border-x-0 border-t-0 glass text-ink"
          : "text-on-dark",
      )}
    >
      <div className="mx-auto flex max-w-[1140px] items-center justify-between px-6">
        <Logo href="/" />
        <div className="flex items-center gap-[22px]">
          <a href="#how" className={link}>
            How it works
          </a>
          <a href="#preview" className={link}>
            Product
          </a>
          <a href="#calendar" className={link}>
            Calendar
          </a>
          {status === "authenticated" && user ? (
            <Link href={homeFor(user)} className={buttonClass("primary", "sm")}>
              Open LunchShare
            </Link>
          ) : (
            <Link href="/login" className={buttonClass("primary", "sm")}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
