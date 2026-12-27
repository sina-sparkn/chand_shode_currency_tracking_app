import { ArrowUpIcon, StarIcon } from "@phosphor-icons/react/ssr";

export function SiteFooter() {
  return (
    <footer className="mt-12 rounded-[28px] bg-[var(--hero-bg)] text-[var(--hero-fg)] border border-[var(--hero-border)] p-6 sm:p-8 lg:p-10">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
        <div className="space-y-2 max-w-sm">
          <p className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--hero-fg)] leading-none">
            Cheghad???
          </p>
          <p className="text-sm text-[var(--hero-muted)] leading-relaxed">
            Open-market currency, gold, coin, and crypto rates for Iran, updated in real time.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-start gap-8 sm:gap-12 text-xs">
          <div className="space-y-2.5">
            <p className="font-semibold text-[var(--hero-fg)]">Sources</p>
            <p className="text-[var(--hero-muted)]">TGJU primary feed</p>
            <p className="text-[var(--hero-muted)]">Iran Market fallback</p>
          </div>

          <div className="flex flex-col items-start gap-2.5">
            <p className="font-semibold text-[var(--hero-fg)]">Project</p>
            <a
              className="group inline-flex items-center gap-2 text-[var(--hero-muted)] hover:text-[var(--hero-fg)] transition-colors"
              target="_blank"
              href="https://github.com/sina-sparkn"
              rel="noopener noreferrer"
            >
              <img
                src="/rounded-logo.svg"
                alt=""
                className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90"
              />
              <span>Built by Sina Zare</span>
            </a>
            <a
              className="inline-flex items-center gap-1.5 text-[var(--hero-muted)] hover:text-[var(--hero-fg)] transition-colors"
              target="_blank"
              href="https://github.com/sina-sparkn/chand_shode_currency_tracking_app"
              rel="noopener noreferrer"
            >
              <StarIcon weight="fill" className="h-3.5 w-3.5 text-amber-500" />
              Star on GitHub
            </a>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-[var(--hero-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--hero-muted)]">
        <p>Reference rates only. Actual street quotes may vary by exchange.</p>
        <a
          href="#"
          aria-label="Back to top"
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-secondary hover:bg-border/70 px-3.5 py-1.5 font-medium text-foreground transition-colors"
        >
          <ArrowUpIcon weight="bold" className="h-3.5 w-3.5" />
          Back to top
        </a>
      </div>
    </footer>
  );
}
