// Placeholder home. Replaced by the landing page in Phase F7.
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[1140px] place-content-center gap-6 px-6">
      <h1 className="text-[clamp(44px,7vw,92px)] font-extrabold">
        Good food should never go to waste.
      </h1>
      <Link
        href="/login"
        className={buttonClass("forest", "md", "justify-self-start")}
      >
        Sign in to LunchShare
      </Link>
    </main>
  );
}
