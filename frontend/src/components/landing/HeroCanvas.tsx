"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

interface Crumb {
  x: number;
  y: number;
  r: number;
  v: number;
}

/**
 * Sparse lime crumbs drifting upward (design §9): ≤ 40 particles (width/30),
 * 1–3px radius, 0.1–0.4px/frame. Paused when the hero is offscreen or the tab
 * is hidden; drawn once (static) under reduced motion.
 */
export function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let crumbs: Crumb[] = [];
    let frame = 0;
    let visible = true;
    const reduced = prefersReducedMotion();

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(201,242,107,.35)";
      for (const c of crumbs) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const resize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
      crumbs = Array.from({ length: Math.min(40, Math.floor(w / 30)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2 + 1,
        v: Math.random() * 0.3 + 0.1,
      }));
      draw();
    };
    const loop = () => {
      for (const c of crumbs) {
        c.y -= c.v;
        if (c.y < -5) c.y = h + 5;
      }
      draw();
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!reduced && visible && !document.hidden && !frame)
        frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    resize();
    start();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
  );
}
