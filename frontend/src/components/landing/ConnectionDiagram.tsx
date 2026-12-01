"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const PATH = "M170 110 C260 20 320 20 400 110 S540 200 630 110";

/** Owner 1011 → booker 1032 with a dot travelling the dashed path (SVG animateMotion, 3.2s). */
export function ConnectionDiagram() {
  // Static on the server and under reduced motion; animated after mount otherwise.
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAnimate(!prefersReducedMotion()), 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <svg
      viewBox="0 0 800 220"
      className="mx-auto w-full max-w-[820px]"
      role="img"
      aria-label="The owner's meal, ID 1011, travels to the booker, ID 1032"
    >
      <defs>
        <marker
          id="arrow"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="4"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8z" fill="#C9F26B" />
        </marker>
      </defs>
      <path
        d={PATH}
        fill="none"
        stroke="#C9F26B"
        strokeWidth="3"
        strokeDasharray="8 8"
        markerEnd="url(#arrow)"
      />
      <g
        fontFamily="var(--font-jetbrains), monospace"
        fontWeight="700"
        textAnchor="middle"
      >
        <rect x="40" y="70" width="140" height="80" rx="14" fill="#165240" />
        <text x="110" y="103" fill="#A8C0B3" fontSize="13">
          Owner
        </text>
        <text x="110" y="134" fill="#FF8A3D" fontSize="26">
          1011
        </text>
        <rect x="620" y="70" width="140" height="80" rx="14" fill="#165240" />
        <text x="690" y="103" fill="#A8C0B3" fontSize="13">
          Booker
        </text>
        <text x="690" y="134" fill="#22A06B" fontSize="26">
          1032
        </text>
      </g>
      <circle
        r="9"
        fill="#FF8A3D"
        cx={animate ? 0 : 400}
        cy={animate ? 0 : 110}
      >
        {animate && (
          <animateMotion dur="3.2s" repeatCount="indefinite" path={PATH} />
        )}
      </circle>
    </svg>
  );
}
