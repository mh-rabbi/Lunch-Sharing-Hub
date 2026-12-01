"use client";

import { useEffect } from "react";
import { loadGsap, MOTION_ANY } from "@/lib/motion";

/**
 * Scroll reveals (design §9), skipped entirely under reduced motion:
 * - [data-reveal] children: y+40, fade, stagger .12 at top 80%
 * - [data-landing-cal] dots: scale 0 → 1, stagger .02, once at top 80%
 */
export function LandingMotion() {
  useEffect(() => {
    let revert: (() => void) | undefined;
    let cancelled = false;
    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_ANY, () => {
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((group) => {
          gsap.from(group.children, {
            y: 40,
            opacity: 0,
            stagger: 0.12,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: { trigger: group, start: "top 80%", once: true },
          });
        });
        const cal = document.querySelector("[data-landing-cal]");
        if (cal) {
          gsap.from(cal.querySelectorAll("i"), {
            scale: 0,
            stagger: 0.02,
            duration: 0.4,
            scrollTrigger: { trigger: cal, start: "top 80%", once: true },
          });
        }
      });
      revert = () => mm.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);
  return null;
}
