import type { ChartPoint, CurrencyData } from "@/lib/currencies";
import { cn } from "@/lib/utils";
import { CurrencyTile } from "./currency-tile";
import { QuickConverter } from "./quick-converter";
import { SpreadGauge } from "./spread-gauge";
import {
  CryptoMarketSection,
  ForeignExchangeSection,
  GoldVaultSection,
  HeroMonolithCard,
} from "./market-sections";

interface CurrencyGridProps {
  allCurrencies: CurrencyData[];
  currencies: CurrencyData[];
  heroSymbol: string;
  heroHistory: ChartPoint[];
  heroHistoryError?: boolean;
  onCurrencySelect?: (currency: CurrencyData) => void;
  onClearSearch?: () => void;
  onRetry?: () => void;
  activeTab: string;
  searchQuery: string;
  sortMode: "featured" | "gainers" | "losers" | "price";
}

export function CurrencyGrid({
  allCurrencies,
  currencies,
  heroSymbol,
  heroHistory,
  heroHistoryError = false,
  onCurrencySelect,
  onClearSearch,
  onRetry,
  activeTab,
  searchQuery,
  sortMode,
}: CurrencyGridProps) {
  const isSearching = searchQuery.trim().length > 0;
  const isSortedFlat = sortMode !== "featured";

  const hero = currencies.find((c) => c.symbol === heroSymbol) ?? currencies[0];

  if (currencies.length === 0) {
    return (
      <div className="rounded-[28px] border border-dashed border-border bg-card p-14 text-center">
        <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
          {isSearching ? `No matches for "${searchQuery}"` : "No market data loaded yet"}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {isSearching
            ? "Try a name or ticker like Dollar, Gold, or BTC."
            : "Unable to load live quotes right now."}
        </p>
        {isSearching && onClearSearch ? (
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-5 inline-flex items-center rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            Clear search
          </button>
        ) : !isSearching && onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            Retry
          </button>
        ) : null}
      </div>
    );
  }

  if (isSearching || isSortedFlat) {
    const title = isSearching
      ? "Search results"
      : sortMode === "gainers"
      ? "Top gainers"
      : sortMode === "losers"
      ? "Biggest drops"
      : "Highest price";
    return (
      <div className="hero-stage space-y-4">
        <div className="flex items-baseline justify-between px-0.5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-foreground">
            {title}
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {currencies.length} {currencies.length === 1 ? "asset" : "assets"}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {currencies.map((currency) => (
            <CurrencyTile
              key={currency.symbol}
              currency={currency}
              variant="spotlight"
              tone={
                currency.category === "gold"
                  ? "gold"
                  : currency.category === "cryptocurrency"
                  ? "crypto"
                  : "default"
              }
              onClick={onCurrencySelect ? () => onCurrencySelect(currency) : undefined}
            />
          ))}
        </div>
      </div>
    );
  }

  const usd = allCurrencies.find((c) => c.symbol === "USD");
  const usdt = allCurrencies.find((c) => c.symbol === "USDT_IRT");
  const gold18 = allCurrencies.find((c) => c.symbol === "IR_GOLD_18K");
  const btc = allCurrencies.find((c) => c.symbol === "BTC");

  const isAll = activeTab === "all";
  const showTetherGap = isAll || activeTab === "currency";
  const tabSpotlights = isAll
    ? [gold18, btc].filter((c): c is CurrencyData => !!c)
    : currencies.filter((c) => c.symbol !== hero.symbol).slice(0, 2);
  const topUsed = new Set([
    hero.symbol,
    ...tabSpotlights.map((c) => c.symbol),
  ]);

  const currencyItems = currencies.filter(
    (c) => c.category === "currency" && !topUsed.has(c.symbol)
  );
  const goldItems = currencies.filter(
    (c) => c.category === "gold" && !topUsed.has(c.symbol)
  );
  const cryptoItems = currencies.filter(
    (c) => c.category === "cryptocurrency" && !topUsed.has(c.symbol)
  );

  return (
    <div className="space-y-8 md:space-y-10">
      <section className="hero-stage grid grid-cols-2 md:grid-cols-12 gap-3.5">
        <HeroMonolithCard
          hero={hero}
          heroHistory={heroHistory}
          heroHistoryError={heroHistoryError}
          onSelect={onCurrencySelect}
        />

        <div
          className={cn(
            "col-span-2",
            showTetherGap ? "sm:col-span-1 md:col-span-3" : "md:col-span-6"
          )}
        >
          <QuickConverter currencies={allCurrencies} />
        </div>

        {showTetherGap && (
          <div className="col-span-2 sm:col-span-1 md:col-span-3">
            <SpreadGauge usd={usd} usdt={usdt} onOpen={onCurrencySelect} />
          </div>
        )}

        {tabSpotlights.map((item) => (
          <div key={item.symbol} className="col-span-1 md:col-span-3">
            <CurrencyTile
              currency={item}
              variant="spotlight"
              tone={
                item.category === "gold"
                  ? "gold"
                  : item.category === "cryptocurrency"
                  ? "crypto"
                  : "default"
              }
              onClick={onCurrencySelect ? () => onCurrencySelect(item) : undefined}
            />
          </div>
        ))}
      </section>

      {(isAll || activeTab === "currency") && (
        <ForeignExchangeSection items={currencyItems} onSelect={onCurrencySelect} />
      )}

      {(isAll || activeTab === "gold") && (
        <GoldVaultSection items={goldItems} onSelect={onCurrencySelect} />
      )}

      {(isAll || activeTab === "crypto") && (
        <CryptoMarketSection items={cryptoItems} onSelect={onCurrencySelect} />
      )}
    </div>
  );
}
