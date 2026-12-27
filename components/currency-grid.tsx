"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { ChartPoint, CurrencyData } from "@/lib/currencies";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { AssetIcon } from "./asset-icon";
import { HeroSparkline } from "./hero-sparkline";
import { CurrencyTile, formatPrice, getUnitHint } from "./currency-tile";
import { QuickConverter } from "./quick-converter";
import { SpreadGauge } from "./spread-gauge";
import { CryptoBoard, MarketLedger } from "./crypto-board";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface CurrencyGridProps {
  allCurrencies: CurrencyData[];
  currencies: CurrencyData[];
  heroSymbol: string;
  heroHistory: ChartPoint[];
  onCurrencySelect: (currency: CurrencyData) => void;
  onClearSearch?: () => void;
  activeTab: string;
  searchQuery: string;
  sortMode: "featured" | "gainers" | "losers" | "price";
}

export function CurrencyGrid({
  allCurrencies,
  currencies,
  heroSymbol,
  heroHistory,
  onCurrencySelect,
  onClearSearch,
  activeTab,
  searchQuery,
  sortMode,
}: CurrencyGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const heroPriceRef = useRef<HTMLSpanElement>(null);
  const isSearching = searchQuery.trim().length > 0;
  const isSortedFlat = sortMode !== "featured";

  const hero = currencies.find((c) => c.symbol === heroSymbol) ?? currencies[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          if (ctx.conditions?.reduceMotion) return;

          // Above-the-fold Bento entrance (snappier during search/filter)
          gsap.from(".hero-stage .bento-item", {
            y: isSearching ? 8 : 18,
            autoAlpha: isSearching ? 0.5 : 0,
            scale: 0.99,
            duration: isSearching ? 0.22 : 0.48,
            ease: "power3.out",
            stagger: { amount: isSearching ? 0.08 : 0.2, from: "start" },
            clearProps: "transform,opacity,visibility",
          });

          // Scroll-triggered entrance for material bands below the fold
          gsap.utils.toArray<HTMLElement>(".reveal-band").forEach((band) => {
            const rect = band.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.98) {
              gsap.from(band, {
                y: 18,
                autoAlpha: 0,
                duration: 0.5,
                delay: 0.12,
                ease: "power3.out",
                clearProps: "transform,opacity,visibility",
              });
              return;
            }
            gsap.from(band, {
              y: 22,
              autoAlpha: 0,
              duration: 0.5,
              ease: "power3.out",
              clearProps: "transform,opacity,visibility",
              scrollTrigger: {
                trigger: band,
                start: "top 96%",
                once: true,
              },
            });
          });
          ScrollTrigger.refresh();
        }
      );

      return () => mm.revert();
    },
    { scope: gridRef, dependencies: [activeTab, isSearching, sortMode] }
  );

      // Quick numeric count-up on hero price without replacing React's text node.
  useGSAP(
    () => {
      const el = heroPriceRef.current;
      const textNode = el?.firstChild;
      if (!el || !textNode || textNode.nodeType !== Node.TEXT_NODE || !hero) return;
      const target = hero.price;
      const isUsd = hero.unit === "دلار";
      const prefix = isUsd ? "$" : "";
      const formattedTarget = `${prefix}${formatPrice(target, isUsd)}`;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        textNode.nodeValue = formattedTarget;
        return;
      }
      const counter = { val: target * 0.94 };
      gsap.to(counter, {
        val: target,
        duration: 0.65,
        ease: "power3.out",
        onUpdate: () => {
          textNode.nodeValue = `${prefix}${formatPrice(counter.val, isUsd)}`;
        },
        onComplete: () => {
          textNode.nodeValue = formattedTarget;
        },
      });
    },
    { scope: gridRef, dependencies: [hero?.symbol, hero?.price] }
  );

  if (currencies.length === 0) {
    return (
      <div className="rounded-[28px] border border-dashed border-border bg-card p-14 text-center">
        <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
          {isSearching ? `No matches for "${searchQuery}"` : "No market data loaded yet"}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {isSearching
            ? "Try a name or ticker like Dollar, Gold, or BTC."
            : "Use Refresh above to pull the latest market quotes."}
        </p>
        {isSearching && onClearSearch && (
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-5 inline-flex items-center rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            Clear search
          </button>
        )}
      </div>
    );
  }

  // Flat sorted/search view
  if (isSearching || isSortedFlat) {
    const title = isSearching
      ? "Search results"
      : sortMode === "gainers"
      ? "Top gainers"
      : sortMode === "losers"
      ? "Biggest drops"
      : "Highest price";
    return (
      <div ref={gridRef} className="hero-stage space-y-4">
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
              onClick={() => onCurrencySelect(currency)}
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

  const heroDelta =
    hero.category === "cryptocurrency" ? hero.change_percent : hero.change_value;
  const heroUp = heroDelta > 0;
  const heroDown = heroDelta < 0;
  const heroIsToman = hero.unit === "تومان";
  const sparkPositive =
    heroHistory.length >= 2
      ? heroHistory[heroHistory.length - 1].price >= heroHistory[0].price
      : !heroDown;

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
    <div ref={gridRef} className="space-y-8 md:space-y-10">
      {/* Act 1: Monumental Hero Bento Stage */}
      <section className="hero-stage grid grid-cols-2 md:grid-cols-12 gap-3.5">
        <button
          type="button"
          onClick={() => onCurrencySelect(hero)}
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
                  <span dir="rtl">{hero.name}</span>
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
              <span
                ref={heroPriceRef}
                className="font-[family-name:var(--font-display)] text-[42px] sm:text-[54px] lg:text-[62px] font-extrabold leading-none tracking-tight text-[var(--hero-fg)] tabular-nums"
              >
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
            <HeroSparkline points={heroHistory} isPositive={sparkPositive} />
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-[var(--hero-border)] text-xs text-[var(--hero-muted)] w-full">
            <span className="tabular-nums truncate block">
              Updated {hero.date} {hero.time} Tehran
            </span>
          </div>
        </button>

        {/* Cobalt Quick Converter */}
        <div
          className={cn(
            "col-span-2",
            showTetherGap ? "sm:col-span-1 md:col-span-3" : "md:col-span-6"
          )}
        >
          <QuickConverter currencies={allCurrencies} />
        </div>

        {/* Tether gap only applies to All and Currency views */}
        {showTetherGap && (
          <div className="col-span-2 sm:col-span-1 md:col-span-3">
            <SpreadGauge usd={usd} usdt={usdt} onOpen={onCurrencySelect} />
          </div>
        )}

        {/* Bottom-right pair of contrasting material benchmarks */}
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
              onClick={() => onCurrencySelect(item)}
            />
          </div>
        ))}
      </section>

      {/* Act 2: Foreign Exchange (top 5 cards + hairline ledger for remaining) */}
      {currencyItems.length > 0 && (isAll || activeTab === "currency") && (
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
              {currencyItems.length} pairs
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {currencyItems.slice(0, 5).map((currency) => (
              <CurrencyTile
                key={currency.symbol}
                currency={currency}
                variant="compact"
                onClick={() => onCurrencySelect(currency)}
              />
            ))}
          </div>
          {currencyItems.length > 5 && (
            <MarketLedger items={currencyItems.slice(5)} onSelect={onCurrencySelect} />
          )}
        </section>
      )}

      {/* Act 3: Gold Vault (Warm Brushed Bullion) */}
      {goldItems.length > 0 && (isAll || activeTab === "gold") && (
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
              {goldItems.length} items
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {goldItems.map((currency) => (
              <CurrencyTile
                key={currency.symbol}
                currency={currency}
                variant="compact"
                tone="gold"
                onClick={() => onCurrencySelect(currency)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Act 4: Crypto Market (spotlight trio + clean hairline ledger) */}
      {cryptoItems.length > 0 && (isAll || activeTab === "crypto") && (
        <CryptoBoard items={cryptoItems} onSelect={onCurrencySelect} />
      )}
    </div>
  );
}
