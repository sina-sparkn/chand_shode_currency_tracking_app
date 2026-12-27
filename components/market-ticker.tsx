import type { CurrencyData } from "@/lib/currencies";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MarketTickerProps {
  currencies: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}

const TICKER_SYMBOLS = [
  "USD",
  "USDT_IRT",
  "EUR",
  "IR_GOLD_18K",
  "IR_COIN_EMAMI",
  "XAUUSD",
  "BTC",
  "ETH",
  "SOL",
];

export function MarketTicker({ currencies, onSelect }: MarketTickerProps) {
  const items = TICKER_SYMBOLS.map((sym) =>
    currencies.find((c) => c.symbol === sym)
  ).filter((c): c is CurrencyData => !!c);

  if (items.length === 0) return null;

  // Duplicate list once for seamless 50% CSS marquee loop.
  const loop = [...items, ...items];

  return (
    <div
      className="ticker-wrap w-full overflow-hidden border-b border-border bg-card text-foreground"
      aria-label="Live market ticker"
    >
      <div className="ticker-track">
        {loop.map((c, idx) => {
          const isUp =
            c.category === "cryptocurrency"
              ? c.change_percent > 0
              : c.change_value > 0;
          const isDown =
            c.category === "cryptocurrency"
              ? c.change_percent < 0
              : c.change_value < 0;
          return (
            <button
              key={`${c.symbol}-${idx}`}
              type="button"
              data-symbol={c.symbol}
              onClick={onSelect ? () => onSelect(c) : undefined}
              aria-hidden={idx >= items.length}
              tabIndex={idx >= items.length ? -1 : 0}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 text-xs whitespace-nowrap hover:bg-secondary/60 transition-colors cursor-pointer border-r border-border"
            >
              <span className="font-semibold text-foreground">
                {c.symbol === "IR_GOLD_18K"
                  ? "18K Gold"
                  : c.symbol === "IR_COIN_EMAMI"
                  ? "Emami"
                  : c.symbol === "USDT_IRT"
                  ? "USDT/IRR"
                  : c.symbol === "XAUUSD"
                  ? "Gold oz"
                  : c.symbol}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {c.unit === "دلار" ? "$" : ""}
                {formatPrice(c.price, c.unit === "دلار")}
              </span>
              <span
                className={cn(
                  "tabular-nums font-semibold",
                  isUp && "text-success",
                  isDown && "text-destructive",
                  !isUp && !isDown && "text-muted-foreground"
                )}
              >
                {c.change_percent > 0 ? "+" : ""}
                {c.change_percent.toFixed(2)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
