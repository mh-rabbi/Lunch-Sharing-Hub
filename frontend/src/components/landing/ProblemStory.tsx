"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { loadGsap, MOTION_DESKTOP } from "@/lib/motion";

const STEPS = [
  "An employee can't come to the office.",
  "Their allocated meal sits unused.",
  "A colleague would happily take it.",
  "But the group chat turns it into a scramble.",
];
const CHAT = [
  { text: "Can't come today, my ID is 1011", mine: false },
  { text: "I'll take it!", mine: true },
  { text: "Wait, I asked first", mine: false },
  { text: "Who confirmed? Scrolling up…", mine: true },
  { text: "…", mine: false },
];

/**
 * Pinned 4-beat story (design §8.2, §9): scroll progress selects the active
 * statement and reveals chat messages up to step + 1. Below 880px or with
 * reduced motion there is no pin and everything is shown (`step = null`).
 */
export function ProblemStory() {
  const pinRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    let revert: (() => void) | undefined;
    let cancelled = false;
    loadGsap().then(({ gsap, ScrollTrigger }) => {
      if (cancelled || !pinRef.current) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_DESKTOP, () => {
        setStep(0);
        const st = ScrollTrigger.create({
          trigger: pinRef.current,
          start: "top top",
          end: "+=1200",
          pin: true,
          scrub: true,
          onUpdate: (self) =>
            setStep(Math.min(3, Math.floor(self.progress * 4))),
        });
        return () => {
          st.kill();
          setStep(null);
        };
      });
      revert = () => mm.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section id="problem" className="scroll-mt-16 py-[120px] md:py-0">
      <div className="mx-auto max-w-[1140px] px-6">
        <div ref={pinRef} className="grid items-center md:h-dvh">
          <div className="grid items-center gap-14 md:grid-cols-2">
            <div>
              <h2 className="text-[clamp(34px,5vw,60px)] font-extrabold">
                Someone is absent. Their lunch isn&apos;t.
              </h2>
              <ul className="mt-[30px]">
                {STEPS.map((s, i) => {
                  const on = step === null || step === i;
                  return (
                    <li
                      key={s}
                      className={cn(
                        "border-l-[3px] py-3.5 pl-[22px] text-[19px] transition-[opacity,border-color] duration-400",
                        on
                          ? "border-orange opacity-100"
                          : "border-line opacity-35",
                      )}
                    >
                      {s}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div
              className="flex flex-col gap-2.5 rounded-card glass p-6"
              aria-label="Group chat example"
            >
              {CHAT.map((m, i) => (
                <p
                  key={i}
                  className={cn(
                    "max-w-[80%] px-3.5 py-2.5 text-sm transition-opacity duration-300",
                    m.mine
                      ? "self-end rounded-[16px_16px_4px_16px] bg-lime text-forest"
                      : "rounded-[16px_16px_16px_4px] border border-line bg-card",
                    step !== null && i > step + 1
                      ? "opacity-15"
                      : "opacity-100",
                  )}
                >
                  {m.text}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
