import type { CurrencyData } from "@/lib/currencies";
import { formatPrice } from "@/lib/format";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";
import { AssetIcon } from "./asset-icon";

interface MarketLedgerProps {
  items: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}

/** Shared hairline 2-column ledger with proportional momentum bars (zero nested boxes). */
export function MarketLedger({ items, onSelect }: MarketLedgerProps) {
  if (items.length === 0) return null;

  const maxAbsPct = Math.max(1, ...items.map((c) => Math.abs(c.change_percent)));
  const split = Math.ceil(items.length / 2);

  return (
    <div className="rounded-[24px] border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:divide-x divide-border">
        {[items.slice(0, split), items.slice(split)].map((column, colIdx) => (
          <div
            key={colIdx}
            className={cn(
              "divide-y divide-border",
              colIdx === 1 && "border-t border-border lg:border-t-0"
            )}
          >
            {column.map((item) => {
              const rounded = Number(item.change_percent.toFixed(2));
              const isUp = rounded > 0;
              const isDown = rounded < 0;
              const isToman = item.unit === "تومان";
              const barWidth = Math.max(
                4,
                Math.round((Math.abs(item.change_percent) / maxAbsPct) * 100)
              );
              return (
                <button
                  key={item.symbol}
                  type="button"
                  data-symbol={item.symbol}
                  onClick={onSelect ? () => onSelect(item) : undefined}
                  className="group w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <AssetIcon currency={item} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate leading-tight">
                        {item.name_en}
                      </p>
                      <p className="text-xs text-muted-foreground">{item.symbol}</p>
                    </div>
                  </div>

                  <div
                    className="hidden sm:flex items-center w-20 shrink-0"
                    aria-hidden="true"
                  >
                    <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                      <span
                        className={cn(
                          "block h-full rounded-full transition-all duration-300",
                          isUp && "bg-success",
                          isDown && "bg-destructive",
                          !isUp && !isDown && "bg-muted-foreground/30"
                        )}
                        style={{ width: `${isUp || isDown ? barWidth : 10}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 shrink-0 min-w-[152px] sm:min-w-[172px]">
                    <span className="text-sm font-semibold text-foreground tabular-nums">
                      {!isToman ? "$" : ""}
                      {formatPrice(item.price, !isToman)}
                      {isToman && (
                        <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                          T
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        "w-[64px] text-right text-xs font-semibold tabular-nums",
                        isUp && "text-success",
                        isDown && "text-destructive",
                        !isUp && !isDown && "text-muted-foreground"
                      )}
                    >
                      {isUp ? "+" : ""}
                      {rounded.toFixed(2)}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

interface CryptoBoardProps {
  items: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}

export function CryptoBoard({ items, onSelect }: CryptoBoardProps) {
  if (items.length === 0) return null;

  const spotlights = items.slice(0, 4);
  const rows = items.slice(4);

  const renderDelta = (pct: number) => {
    const rounded = Number(pct.toFixed(2));
    const isUp = rounded > 0;
    const isDown = rounded < 0;
    return (
      <span
        className={cn(
          "inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums rounded-full px-2 py-0.5 shrink-0",
          isUp && "bg-success/12 text-success",
          isDown && "bg-destructive/12 text-destructive",
          !isUp && !isDown && "bg-secondary text-muted-foreground"
        )}
      >
        {isUp ? (
          <ArrowUpRightIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
        ) : isDown ? (
          <ArrowDownRightIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
        ) : (
          <MinusIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
        )}
        {isUp ? "+" : ""}
        {rounded.toFixed(2)}%
      </span>
    );
  };

  return (
    <section className="reveal-band space-y-4">
      <div className="flex items-baseline justify-between px-0.5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-foreground">
            Crypto market
          </h2>
          <p className="text-xs text-muted-foreground">
            Global 24/7 spot prices in USD
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {items.length} coins
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {spotlights.map((coin) => (
          <button
            key={coin.symbol}
            type="button"
            data-symbol={coin.symbol}
            onClick={onSelect ? () => onSelect(coin) : undefined}
            className="group rounded-[20px] sm:rounded-[22px] border border-border bg-card p-4 sm:p-5 flex flex-col justify-between text-left transition-all duration-150 hover:border-primary/45 hover:bg-secondary/35 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <AssetIcon currency={coin} size="sm" />
              {renderDelta(coin.change_percent)}
            </div>
            <div className="mt-3 min-w-0 w-full">
              <p className="text-sm font-semibold text-foreground truncate leading-snug">
                {coin.name_en}
              </p>
              <p className="text-xs text-muted-foreground">{coin.symbol}</p>
            </div>
            <p className="mt-3.5 font-[family-name:var(--font-display)] text-lg sm:text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none truncate">
              ${formatPrice(coin.price, true)}
            </p>
          </button>
        ))}
      </div>

      <MarketLedger items={rows} onSelect={onSelect} />
    </section>
  );
}
