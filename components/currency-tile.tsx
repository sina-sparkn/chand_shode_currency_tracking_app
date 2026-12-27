"use client";

import type { CurrencyData } from "@/lib/currencies";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { AssetIcon } from "./asset-icon";

export type TileTone = "default" | "gold" | "crypto";
export type TileVariant = "spotlight" | "compact" | "mini";

interface CurrencyTileProps {
  currency: CurrencyData;
  onClick: () => void;
  variant?: TileVariant;
  tone?: TileTone;
  className?: string;
}

const UNIT_HINT: Record<string, string> = {
  JPY: "100 yen",
  IR_GOLD_18K: "per gram",
  IR_GOLD_24K: "per gram",
  IR_GOLD_MELTED: "per mesghal",
  XAUUSD: "per troy oz",
  IR_COIN_1G: "1g coin",
  IR_COIN_QUARTER: "quarter coin",
  IR_COIN_HALF: "half coin",
  IR_COIN_EMAMI: "full coin",
  IR_COIN_BAHAR: "full coin",
};

export function getUnitHint(currency: Pick<CurrencyData, "symbol" | "unit">): string {
  return UNIT_HINT[currency.symbol] ?? currency.symbol;
}

export function formatPrice(price: number, padDecimals = false): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: padDecimals && price >= 1 ? 2 : 0,
    maximumFractionDigits: price < 1 ? 6 : 2,
  }).format(price);
}

export function CurrencyTile({
  currency,
  onClick,
  variant = "compact",
  tone = "default",
  className,
}: CurrencyTileProps) {
  // Base direction on displayed percent so 0.00% never shows a red/green arrow.
  const roundedPct = Number(currency.change_percent.toFixed(2));
  const isUp = roundedPct > 0;
  const isDown = roundedPct < 0;
  const isToman = currency.unit === "تومان";

  const surfaceClass =
    tone === "gold"
      ? "bg-[var(--gold-card)] border-[var(--gold-border)] text-[var(--gold-ink)] hover:border-[#c8aa6d]"
      : tone === "crypto"
      ? "bg-[var(--crypto-card)] border-[var(--crypto-border)] text-[var(--crypto-ink)] hover:border-primary/45"
      : "bg-card border-border text-foreground hover:border-primary/45";

  const mutedClass =
    tone === "gold"
      ? "text-[var(--gold-muted)]"
      : tone === "crypto"
      ? "text-[var(--crypto-muted)]"
      : "text-muted-foreground";

  const badgeClass =
    isUp
      ? "bg-success/12 text-success"
      : isDown
      ? "bg-destructive/12 text-destructive"
      : tone === "gold"
      ? "bg-[#e5d8b8]/70 text-[var(--gold-muted)] dark:bg-white/8"
      : "bg-secondary text-muted-foreground";

  const todayNote =
    variant !== "spotlight"
      ? null
      : Math.abs(currency.change_value) === 0 && !isUp && !isDown
      ? "Unchanged today"
      : currency.category === "cryptocurrency"
      ? `${isUp ? "+" : ""}${currency.change_percent.toFixed(2)}% in 24h`
      : `${currency.change_value > 0 ? "+" : ""}${formatPrice(currency.change_value)} Toman today`;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "bento-item group relative flex flex-col justify-between text-left w-full h-full border transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
        surfaceClass,
        variant === "spotlight" && "rounded-[24px] p-5 min-h-[168px]",
        variant === "compact" && "rounded-[18px] p-4 min-h-[144px]",
        variant === "mini" && "rounded-[16px] p-3.5 min-h-[122px]",
        className
      )}
    >
      {/* Row 1: Icon left, % badge right — never collides at any width */}
      <div className="flex items-center justify-between gap-2 w-full">
        <AssetIcon
          currency={currency}
          size={variant === "spotlight" ? "md" : "sm"}
        />
        <span
          className={cn(
            "inline-flex items-center gap-0.5 font-semibold tabular-nums rounded-full shrink-0",
            variant === "mini" ? "text-[11px] px-1.5 py-0.5" : "text-xs px-2 py-0.5",
            badgeClass
          )}
        >
          {isUp ? (
            <ArrowUpRightIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
          ) : isDown ? (
            <ArrowDownRightIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
          ) : (
            <MinusIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
          )}
          {Math.abs(roundedPct).toFixed(2)}%
        </span>
      </div>

      {/* Row 2: Full asset name + unit hint */}
      <div className={cn("w-full", variant === "mini" ? "mt-2.5" : "mt-3.5")}>
        <p
          className={cn(
            "font-semibold leading-snug truncate",
            variant === "spotlight" ? "text-[15px]" : "text-sm"
          )}
        >
          {currency.name_en}
        </p>
        <p className={cn("text-xs truncate", mutedClass)}>
          {getUnitHint(currency)}
        </p>
      </div>

      {/* Row 3: Consistent price baseline */}
      <div className={cn("w-full", variant === "mini" ? "mt-3" : "mt-4")}>
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
          <span
            className={cn(
              "font-[family-name:var(--font-display)] font-bold tracking-tight tabular-nums leading-none",
              variant === "spotlight" && "text-2xl sm:text-[26px]",
              variant === "compact" && "text-lg sm:text-[21px]",
              variant === "mini" && "text-base"
            )}
          >
            {!isToman ? "$" : ""}
            {formatPrice(currency.price, !isToman)}
          </span>
          {isToman && (
            <span className={cn("text-[11px] font-medium", mutedClass)}>
              Toman
            </span>
          )}
        </div>
        {todayNote && (
          <p className={cn("mt-1.5 text-xs tabular-nums truncate", mutedClass)}>
            {todayNote}
          </p>
        )}
      </div>
    </button>
  );
}
