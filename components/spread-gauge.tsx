"use client";

import type { CurrencyData } from "@/lib/currencies";
import { cn } from "@/lib/utils";

interface SpreadGaugeProps {
  usd?: CurrencyData;
  usdt?: CurrencyData;
  onOpen: (currency: CurrencyData) => void;
}

export function SpreadGauge({ usd, usdt, onOpen }: SpreadGaugeProps) {
  if (!usd || !usdt || usd.price <= 0) return null;

  const gap = usdt.price - usd.price;
  const pct = (gap / usd.price) * 100;
  // Map -5%..+5% across the gauge bar.
  const markerPos = Math.min(Math.max(((pct + 5) / 10) * 100, 6), 94);
  const higher = gap >= 0;

  return (
    <button
      type="button"
      onClick={() => onOpen(usdt)}
      className="bento-item w-full rounded-[24px] p-5 flex flex-col justify-between text-left bg-secondary/90 border border-border hover:border-primary/45 transition-colors cursor-pointer h-full min-h-[168px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="text-sm font-semibold text-foreground">
          Tether gap
        </span>
        <span
          className={cn(
            "text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full shrink-0",
            higher
              ? "bg-primary/12 text-primary"
              : "bg-success/12 text-success"
          )}
        >
          {pct > 0 ? "+" : ""}
          {pct.toFixed(2)}%
        </span>
      </div>

      <div className="mt-3 space-y-3 w-full">
        <div>
          <p className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {gap > 0 ? "+" : ""}
            {Math.round(gap).toLocaleString("en-US")}{" "}
            <span className="text-xs font-medium text-muted-foreground font-sans">
              Toman
            </span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {Math.abs(gap) < 100
              ? "Tether tracks the street dollar closely."
              : higher
              ? "Tether trades above the street dollar."
              : "Tether trades below the street dollar."}
          </p>
        </div>

        <div className="space-y-1.5 w-full">
          <div className="relative h-2 w-full rounded-full bg-background/80 border border-border">
            <span
              aria-hidden="true"
              className="absolute top-0 bottom-0 left-1/2 w-px bg-muted-foreground/40"
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-primary ring-2 ring-card transition-all duration-300"
              style={{ left: `${markerPos}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
            <span>−5%</span>
            <span>Parity</span>
            <span>+5%</span>
          </div>
        </div>
      </div>
    </button>
  );
}
