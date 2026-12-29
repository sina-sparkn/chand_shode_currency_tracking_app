import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";

export const metadata: Metadata = {
  title: "404 — Page not found",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 sm:px-6 py-10">
      <div className="w-full max-w-[600px]">
        <main className="hero-monolith rounded-[30px] p-7 sm:p-10 space-y-7">
          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-[var(--hero-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden="true" />
              Page not found
            </span>
            <span className="text-xs font-medium text-[var(--hero-muted)] tabular-nums">
              HTTP 404
            </span>
          </div>

          <div className="relative z-10 space-y-3">
            <p className="font-[family-name:var(--font-display)] text-[84px] sm:text-[108px] font-extrabold leading-none tracking-tight text-[var(--hero-fg)] tabular-nums">
              404
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-[var(--hero-fg)]">
              This rate isn&apos;t on the board.
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--hero-muted)] leading-relaxed max-w-md">
              The link you followed may be outdated or mistyped. Jump back to live open-market prices below.
            </p>
          </div>

          <div className="relative z-10 flex items-center pt-6 border-t border-[var(--hero-border)]">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--cobalt-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cobalt-fg)] hover:opacity-92 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeftIcon weight="bold" className="h-4 w-4" aria-hidden="true" />
              Back to live rates
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
