// GSAP is loaded on demand (landing only) so other routes never ship it.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Media query where scroll animations run: desktop width and motion allowed. */
export const MOTION_DESKTOP =
  "(min-width: 880px) and (prefers-reduced-motion: no-preference)";
export const MOTION_ANY = "(prefers-reduced-motion: no-preference)";

let loading: Promise<{
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
}> | null = null;

/** Dynamically import GSAP + ScrollTrigger once and register the plugin. */
export function loadGsap() {
  loading ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
    ([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    },
  );
  return loading;
}
