export function RouteSkeleton({ kind }: { kind: "post" | "profile" | "write" | "notifications" }) {
  const widths = kind === "write" ? ["w-full", "w-4/5", "w-11/12", "w-2/3"] : ["w-full", "w-5/6", "w-11/12"];

  return (
    <main aria-busy="true" aria-label="Memuat halaman" className="mx-auto min-h-[70vh] max-w-[720px] px-4 py-8">
      <div aria-hidden="true" className="animate-pulse">
        {kind === "post" ? <div className="mb-7 aspect-[2/1] rounded-2xl bg-black/[0.07] dark:bg-white/[0.08]" /> : null}
        <div className="h-3 w-24 rounded bg-black/[0.08] dark:bg-white/[0.1]" />
        <div className="mt-4 h-9 w-3/4 rounded bg-black/[0.1] dark:bg-white/[0.12]" />
        {kind === "profile" || kind === "post" ? <div className="mt-6 h-14 w-52 rounded-full bg-black/[0.07] dark:bg-white/[0.08]" /> : null}
        <div className="mt-8 space-y-4">
          {widths.map((width, index) => <div className={`h-4 rounded bg-black/[0.07] dark:bg-white/[0.08] ${width}`} key={index} />)}
        </div>
        {kind === "notifications" ? <div className="mt-8 h-32 rounded-2xl border border-[var(--line)] bg-black/[0.04] dark:bg-white/[0.04]" /> : null}
        {kind === "write" ? <div className="mt-8 h-64 rounded-2xl border border-[var(--line)] bg-black/[0.04] dark:bg-white/[0.04]" /> : null}
      </div>
    </main>
  );
}
