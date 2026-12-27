import type { ChartPoint, CurrencyData } from "@/lib/currencies";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";
import { AssetIcon } from "./asset-icon";
import { HeroSparkline } from "./hero-sparkline";
import { CurrencyTile, formatPrice, getUnitHint } from "./currency-tile";
import { CryptoBoard, MarketLedger } from "./crypto-board";

export function HeroMonolithCard({
  hero,
  heroHistory,
  heroHistoryError = false,
  onSelect,
}: {
  hero: CurrencyData;
  heroHistory: ChartPoint[];
  heroHistoryError?: boolean;
  onSelect?: (currency: CurrencyData) => void;
}) {
  const heroDelta =
    hero.category === "cryptocurrency" ? hero.change_percent : hero.change_value;
  const heroUp = heroDelta > 0;
  const heroDown = heroDelta < 0;
  const heroIsToman = hero.unit === "تومان";
  const sparkPositive =
    heroHistory.length >= 2
      ? heroHistory[heroHistory.length - 1].price >= heroHistory[0].price
      : !heroDown;

  return (
    <button
      type="button"
      data-symbol={hero.symbol}
      onClick={onSelect ? () => onSelect(hero) : undefined}
      className="hero-monolith bento-item col-span-2 md:col-span-6 md:row-span-2 rounded-[30px] p-6 md:p-8 flex flex-col justify-between text-left transition-transform duration-150 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer min-h-[364px]"
    >
      <div className="relative z-10 flex items-start justify-between gap-4 w-full">
        <div className="flex items-center gap-3.5 min-w-0">
          <AssetIcon currency={hero} size="lg" priority />
          <div className="min-w-0">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--hero-fg)] truncate">
              {hero.name_en}
            </h2>
            <p className="flex items-center gap-1.5 text-sm text-[var(--hero-muted)] truncate">
              <span lang="fa" dir="rtl">{hero.name}</span>
              <span dir="ltr">({getUnitHint(hero)})</span>
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tabular-nums shrink-0",
            heroUp && "bg-success/12 text-success",
            heroDown && "bg-destructive/12 text-destructive",
            !heroUp && !heroDown && "bg-secondary text-[var(--hero-muted)]"
          )}
        >
          {heroUp ? (
            <ArrowUpRightIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />
          ) : heroDown ? (
            <ArrowDownRightIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <MinusIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
          )}
          {hero.change_percent > 0 ? "+" : ""}
          {hero.change_percent.toFixed(2)}%
        </span>
      </div>

      <div className="relative z-10 my-6 space-y-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="font-[family-name:var(--font-display)] text-[42px] sm:text-[54px] lg:text-[62px] font-extrabold leading-none tracking-tight text-[var(--hero-fg)] tabular-nums">
            {`${heroIsToman ? "" : "$"}${formatPrice(hero.price, !heroIsToman)}`}
          </span>
          {heroIsToman && (
            <span className="text-base font-medium text-[var(--hero-muted)]">
              Toman
            </span>
          )}
        </div>
        <p className="text-xs text-[var(--hero-muted)] tabular-nums">
          {heroDelta === 0
            ? "Unchanged today"
            : hero.category === "cryptocurrency"
            ? `${hero.change_percent > 0 ? "+" : ""}${hero.change_percent.toFixed(2)}% over 24 hours`
            : `${hero.change_value > 0 ? "+" : ""}${formatPrice(hero.change_value)} Toman today`}
        </p>
      </div>

      <div className="relative z-10 w-full">
        <HeroSparkline
          points={heroHistory}
          isPositive={sparkPositive}
          error={heroHistoryError}
        />
      </div>

      <div className="relative z-10 mt-6 pt-4 border-t border-[var(--hero-border)] text-xs text-[var(--hero-muted)] w-full">
        <span className="tabular-nums truncate block">
          Updated {hero.date} {hero.time} Tehran
        </span>
      </div>
    </button>
  );
}

export function ForeignExchangeSection({
  items,
  onSelect,
}: {
  items: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="reveal-band space-y-3.5">
      <div className="flex items-baseline justify-between px-0.5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-foreground">
            Foreign exchange
          </h2>
          <p className="text-xs text-muted-foreground">
            Street-market rates quoted in Toman
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {items.length} pairs
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.slice(0, 5).map((currency) => (
          <CurrencyTile
            key={currency.symbol}
            currency={currency}
            variant="compact"
            onClick={onSelect ? () => onSelect(currency) : undefined}
          />
        ))}
      </div>
      {items.length > 5 && (
        <MarketLedger items={items.slice(5)} onSelect={onSelect} />
      )}
    </section>
  );
}

export function GoldVaultSection({
  items,
  onSelect,
}: {
  items: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="reveal-band rounded-[30px] border border-[var(--gold-border)] bg-[var(--gold-bg)] p-5 sm:p-6 space-y-4">
      <div className="flex items-baseline justify-between px-0.5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--gold-ink)]">
            Gold and coins
          </h2>
          <p className="text-xs text-[var(--gold-muted)]">
            Bullion, Tehran coins, and global spot ounce
          </p>
        </div>
        <span className="text-xs font-medium text-[var(--gold-muted)] tabular-nums">
          {items.length} items
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((currency) => (
          <CurrencyTile
            key={currency.symbol}
            currency={currency}
            variant="compact"
            tone="gold"
            onClick={onSelect ? () => onSelect(currency) : undefined}
          />
        ))}
      </div>
    </section>
  );
}

export function CryptoMarketSection({
  items,
  onSelect,
}: {
  items: CurrencyData[];
  onSelect?: (currency: CurrencyData) => void;
}) {
  return <CryptoBoard items={items} onSelect={onSelect} />;
}
