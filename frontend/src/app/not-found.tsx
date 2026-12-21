import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { buttonClass } from "@/components/ui/Button";

/** Exported as 404.html; Cloudflare Pages serves it for unknown paths. */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo href="/" className="justify-center" />
        <h1 className="mt-8 text-[clamp(30px,4vw,44px)] font-extrabold">
          Page not found
        </h1>
        <p className="mt-2 text-muted">
          That page doesn&apos;t exist. Check the link or start again.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/login" className={buttonClass("forest")}>
            Sign in
          </Link>
          <Link href="/" className={buttonClass("ghost")}>
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
