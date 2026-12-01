"use client";

import { useEffect, useState } from "react";
import { MealTicket } from "@/components/brand/MealTicket";
import { prefersReducedMotion } from "@/lib/motion";
import { P } from "./sample";

const cls = "absolute w-[270px] animate-bob md:w-[310px]";

/** Three floating glass tickets; the top one flips Available ⇄ Booked every 3.2s. */
export function HeroTickets() {
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => setBooked((b) => !b), 3200);
    return () => clearInterval(id);
  }, []);

  return (
    <div aria-hidden className="relative h-[330px] md:h-[420px]">
      <MealTicket
        variant="dark"
        className={cls}
        style={{ top: 0, left: 10, animationDuration: "2.6s" }}
        owner={P("1007", "Sadia Islam")}
        status={booked ? "BOOKED" : "AVAILABLE"}
        meta={booked ? "Booker 1032 · Imran Hossain" : "Listed 9:42 AM"}
      />
      <MealTicket
        variant="dark"
        className={cls}
        style={{
          top: 150,
          left: 90,
          animationDuration: "3s",
          ["--bob" as string]: "14px",
        }}
        owner={P("1011", "Mehedi Hasan")}
        status="AVAILABLE"
        meta="Listed 10:05 AM"
      />
      <MealTicket
        variant="dark"
        className={cls}
        style={{ top: 300, left: 0, animationDuration: "3.4s" }}
        owner={P("1029", "Tasnim Akter")}
        status="BOOKED"
        meta="Booker 1040 · Arif Khan"
      />
    </div>
  );
}
