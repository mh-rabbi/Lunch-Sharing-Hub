// F0 placeholder: confirms fonts, tokens, glass and blooms.
// Replaced by the landing page in Phase F7.
export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[1140px] place-content-center gap-6 px-6">
      <h1 className="text-[clamp(44px,7vw,92px)] font-extrabold">
        Good food should never go to waste.
      </h1>
      <div className="flex max-w-sm overflow-hidden rounded-ticket glass">
        <div className="flex min-w-24 flex-col justify-center border-r-2 border-dashed border-line bg-orange/16 px-4 py-3.5">
          <small className="text-[11px] text-muted">Owner</small>
          <b className="font-mono text-[28px] leading-none tracking-tight text-orange-ink">
            1011
          </b>
        </div>
        <div className="px-4 py-3.5">
          <b>LunchShare</b>
          <p className="text-[13px] text-muted">Frontend foundation ready.</p>
        </div>
      </div>
    </main>
  );
}
