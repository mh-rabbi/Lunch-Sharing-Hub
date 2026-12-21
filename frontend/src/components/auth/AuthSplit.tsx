import { Logo } from "@/components/brand/Logo";

/**
 * Split-screen auth layout (design §10): forest panel on the left (hidden
 * below 880px), form on the right.
 */
export function AuthSplit({
  aside,
  note,
  children,
}: {
  aside: React.ReactNode;
  note: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-10 bg-forest bloom-dark p-10 text-on-dark md:flex">
        <Logo href="/" />
        <div>{aside}</div>
        <p className="text-[13px] text-on-dark-muted">{note}</p>
      </aside>
      <main className="grid place-items-center p-[30px]">
        <div className="w-full max-w-[400px]">
          <Logo href="/" className="mb-10 md:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}

/** Large form heading used on auth screens. */
export function AuthTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-1.5 text-[40px] font-extrabold">{children}</h1>;
}
