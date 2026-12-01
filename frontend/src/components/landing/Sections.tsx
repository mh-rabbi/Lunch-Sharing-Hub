import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { MealTicket } from "@/components/brand/MealTicket";
import { Calendar, CalendarLegend } from "@/components/calendar/Calendar";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConnectionDiagram } from "./ConnectionDiagram";
import { HeroCanvas } from "./HeroCanvas";
import { HeroTickets } from "./HeroTickets";
import { SAMPLE_DAYS, SAMPLE_MEALS, SAMPLE_MONTH } from "./sample";

const wrap = "mx-auto w-full max-w-[1140px] px-6";
const h2 = "text-[clamp(34px,5vw,60px)] font-extrabold";

export function Hero() {
  return (
    <header className="relative flex min-h-dvh items-center overflow-hidden bg-forest bloom-dark pt-[110px] pb-[70px] text-white">
      <HeroCanvas />
      <div
        className={`${wrap} relative grid items-center gap-10 md:grid-cols-[1.1fr_.9fr]`}
      >
        <div>
          <h1 className="animate-rise-y text-[clamp(44px,7vw,92px)] font-extrabold">
            Good food should never go to waste.
          </h1>
          <p className="my-[22px] mb-8 max-w-[480px] animate-rise text-[19px] text-on-dark-muted [animation-delay:.1s]">
            Share your unused office meal. Let someone else enjoy it. A smarter
            way to make every meal count at Neoscoder.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className={buttonClass(
                "primary",
                "md",
                "animate-rise [animation-delay:.2s]",
              )}
            >
              Get started
            </Link>
            <a
              href="#how"
              className={buttonClass(
                "ghost",
                "md",
                "animate-rise text-white [animation-delay:.3s]",
              )}
            >
              Explore how it works
            </a>
          </div>
        </div>
        <HeroTickets />
      </div>
    </header>
  );
}

export function Solution() {
  return (
    <section className="bg-forest bloom-dark py-[120px] text-on-dark">
      <div className={`${wrap} text-center`}>
        <h2 className={h2}>One platform. Every meal connected.</h2>
        <p className="mx-auto mt-4 mb-10 max-w-[520px] text-on-dark-muted">
          Owners share. Colleagues book. The owner&apos;s identity travels with
          the meal until it reaches the counter.
        </p>
        <ConnectionDiagram />
      </div>
    </section>
  );
}

const STEPS = [
  ["Step 01", "Share", "List your allocated meal before 1:45 PM."],
  ["Step 02", "Book", "A colleague claims it. One meal each, per day."],
  ["Step 03", "Collect", "Tell the counter the original owner's Enroll ID."],
];
const FLOW = [
  ["Meal owner", "1011"],
  ["Available meal", "Ticket"],
  ["Booker", "1032"],
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 py-[120px]">
      <div className={wrap}>
        <h2 className={h2}>Three steps. One counter.</h2>
        <ol data-reveal className="my-12 grid gap-5 md:grid-cols-3">
          {STEPS.map(([n, title, text]) => (
            <li key={n} className="rounded-card glass p-6">
              <span className="font-mono text-sm font-bold text-orange-ink">
                {n}
              </span>
              <h3 className="mt-2.5 mb-1.5 text-[26px]">{title}</h3>
              <p className="text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <div
          data-reveal
          className="grid grid-cols-2 gap-3.5 rounded-card bg-forest bloom-dark p-6 text-on-dark md:grid-cols-4"
          aria-label="How a meal flows from owner to counter"
        >
          {FLOW.map(([label, value]) => (
            <div
              key={label}
              className="rounded-ticket glass-dark p-[18px] text-center"
            >
              <small>{label}</small>
              <b className="block font-mono text-[22px] text-lime">{value}</b>
            </div>
          ))}
          <div className="rounded-ticket bg-lime p-[18px] text-center text-forest">
            <small>Lunch counter</small>
            <b className="block font-mono text-[22px]">Serve 1011</b>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductPreview() {
  return (
    <section id="preview" className="scroll-mt-16 py-[120px]">
      <div className={wrap}>
        <h2 className={`${h2} mb-9`}>Everything today, at a glance.</h2>
        <div
          aria-hidden
          className="grid gap-[18px] rounded-frame bg-forest bloom-dark p-[18px] text-on-dark shadow-[0_40px_80px_-30px_rgba(15,59,44,.6)] md:grid-cols-[1.2fr_.8fr]"
        >
          <div className="grid content-start gap-3">
            <Card className="glass-dark p-4">
              <div className="flex items-center justify-between">
                <b>Today</b>
                <Badge tone="booked">Open until 1:45 PM</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3.5">
                {[
                  [2, "Available"],
                  [4, "Booked"],
                ].map(([n, label]) => (
                  // Plain translucent tile: no blur inside the blurred card (design §20)
                  <div
                    key={label}
                    className="rounded-card border border-white/18 bg-white/8 p-[18px]"
                  >
                    <b className="block font-display text-[40px] leading-none font-extrabold">
                      {n}
                    </b>
                    <span className="text-[13px] text-on-dark-muted">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
            {SAMPLE_MEALS.map((m) => (
              <MealTicket
                key={m.owner.enrollId}
                variant="dark"
                owner={m.owner}
                status={m.booker ? "BOOKED" : "AVAILABLE"}
                meta={
                  m.booker
                    ? `Listed ${m.listed} · Booker ${m.booker.enrollId} ${m.booker.name}`
                    : `Listed ${m.listed}`
                }
              />
            ))}
          </div>
          <div>
            <Card className="glass-dark p-4">
              <Calendar
                month={SAMPLE_MONTH}
                days={SAMPLE_DAYS}
                variant="dark"
                showLegend={false}
              />
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ActivityCalendar() {
  return (
    <section id="calendar" className="scroll-mt-16 py-[120px]">
      <div
        className={`${wrap} grid items-center gap-5 md:grid-cols-[1.4fr_1fr]`}
      >
        <div>
          <h2 className={h2}>Every shared meal, on the calendar.</h2>
          <p className="my-[18px] max-w-[440px] text-muted">
            Browse earlier days to see who shared and who booked. Orange means
            shared. Green means booked.
          </p>
          <CalendarLegend />
        </div>
        <Card data-landing-cal>
          <Calendar
            month={SAMPLE_MONTH}
            days={SAMPLE_DAYS}
            showLegend={false}
          />
        </Card>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-forest bloom-dark py-[120px] text-center text-on-dark">
      <div className={wrap}>
        <h2 className={h2}>Make every meal count.</h2>
        <p className="mt-4 mb-[30px] text-on-dark-muted">
          Be part of a smarter and more connected lunch-sharing experience.
        </p>
        <Link href="/login" className={buttonClass("primary")}>
          Sign in to LunchShare
        </Link>
      </div>
    </section>
  );
}

export function Footer() {
  const link =
    "inline-flex min-h-10 items-center text-[#D6E6DC] hover:text-white";
  return (
    <footer className="bg-footer pt-[50px] pb-[60px] text-[#A8C0B3]">
      <div className={wrap}>
        <Logo label="Neoscoder LunchShare" className="mb-3.5 text-white" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
          <a href="#problem" className={link}>
            About
          </a>
          <a href="#how" className={link}>
            How it works
          </a>
          <Link href="/login" className={link}>
            Sign in
          </Link>
        </nav>
        <p className="mt-5 text-[13px]">
          © 2026 Neoscoder. Accounts are created by administrators.
        </p>
      </div>
    </footer>
  );
}
