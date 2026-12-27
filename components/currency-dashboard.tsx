"use client";

import { useState, useEffect, useRef, useLayoutEffect } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { ChartPoint, CurrencyData } from "@/lib/currencies";
import { CurrencyGrid } from "@/components/currency-grid";
import { CurrencyDrawer } from "@/components/currency-drawer";
import { MarketTicker } from "@/components/market-ticker";
import { ThemeToggle } from "@/components/theme-toggle";
import { PWAInstallButton } from "@/components/pwa-install-button";
import { OfflineIndicator } from "@/components/offline-indicator";
import {
  ArrowUpIcon,
  CaretDownIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  StarIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

type TabKey = "all" | "currency" | "gold" | "crypto";
type SortMode = "featured" | "gainers" | "losers" | "price";

const TABS: { id: TabKey; label: string }[] = [
  { id: "all", label: "All" },
  { id: "currency", label: "Currency" },
  { id: "gold", label: "Gold" },
  { id: "crypto", label: "Crypto" },
];

const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "gainers", label: "Top gainers" },
  { id: "losers", label: "Biggest drops" },
  { id: "price", label: "Highest price" },
];

const HERO_BY_TAB: Record<TabKey, string> = {
  all: "USD",
  currency: "USD",
  gold: "IR_GOLD_18K",
  crypto: "BTC",
};

interface CurrencyDashboardProps {
  initialCurrencies: CurrencyData[];
  initialHeroHistory?: Record<string, ChartPoint[]>;
  initialError?: boolean;
}

function formatTehranClock(now: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function CurrencyDashboard({
  initialCurrencies,
  initialHeroHistory = {},
  initialError = false,
}: CurrencyDashboardProps) {
  const [currencies, setCurrencies] = useState<CurrencyData[]>(initialCurrencies);
  const [heroHistoryMap, setHeroHistoryMap] =
    useState<Record<string, ChartPoint[]>>(initialHeroHistory);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyData | null>(null);
  const [isLoading, setIsLoading] = useState(initialCurrencies.length === 0 && !initialError);
  const [fetchError, setFetchError] = useState(initialError);
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [sortMode, setSortMode] = useState<SortMode>("featured");
  const [searchQuery, setSearchQuery] = useState("");
  const [tehranTime, setTehranTime] = useState<string>("");

  const pageRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tabPillRef = useRef<HTMLSpanElement>(null);
  const tabBtnRefs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});
  const pillInitializedRef = useRef(false);

  const heroSymbol = HERO_BY_TAB[activeTab];

  // Live ticking Tehran clock (client-only to avoid SSR hydration mismatch).
  useEffect(() => {
    const tick = () => setTehranTime(formatTehranClock(new Date()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 10_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  // Focus search with "/" and clear with Escape.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === searchRef.current) {
        setSearchQuery("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Masthead choreography once on mount.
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
          gsap.from(".masthead-enter", {
            y: -12,
            autoAlpha: 0,
            duration: 0.45,
            ease: "power3.out",
            stagger: 0.055,
            clearProps: "transform,opacity,visibility",
          });
        }
      );
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  // Glide active tab pill smoothly on switch; snap only on initial mount/resize.
  useLayoutEffect(() => {
    const btn = tabBtnRefs.current[activeTab];
    const pill = tabPillRef.current;
    if (!btn || !pill) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isInitial = !pillInitializedRef.current;
    pillInitializedRef.current = true;

    const snap = () => {
      gsap.set(pill, { x: btn.offsetLeft, width: btn.offsetWidth });
    };

    if (isInitial || reduce) {
      snap();
    } else {
      gsap.to(pill, {
        x: btn.offsetLeft,
        width: btn.offsetWidth,
        duration: 0.38,
        ease: "back.out(1.15)",
        overwrite: "auto",
      });
    }

    let active = true;
    if (isInitial) {
      void document.fonts.ready.then(() => {
        if (active) snap();
      });
    }
    const onResize = () => snap();
    window.addEventListener("resize", onResize);
    return () => {
      active = false;
      window.removeEventListener("resize", onResize);
    };
  }, [activeTab]);

  // Lazy-fetch hero sparkline when switching tabs.
  useEffect(() => {
    if (heroHistoryMap[heroSymbol]) return;
    let cancelled = false;
    fetch(`/api/currencies/${encodeURIComponent(heroSymbol)}/history?days=30`)
      .then((res) => (res.ok ? res.json() : []))
      .then((points: ChartPoint[]) => {
        if (!cancelled && Array.isArray(points) && points.length >= 2) {
          setHeroHistoryMap((prev) => ({ ...prev, [heroSymbol]: points }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [heroSymbol, heroHistoryMap]);

  const fetchCurrencyData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const response = await fetch("/api/currencies");
      if (!response.ok) throw new Error(`API request failed: ${response.status}`);
      const data = await response.json();
      setCurrencies(data);
      setFetchError(false);
    } catch (error) {
      console.error("Failed to fetch currency data:", error);
      setFetchError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      void fetchCurrencyData(false);
    }, 300_000);
    return () => clearInterval(interval);
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCurrencies = currencies
    .filter((c) => {
      if (activeTab === "currency" && c.category !== "currency") return false;
      if (activeTab === "gold" && c.category !== "gold") return false;
      if (activeTab === "crypto" && c.category !== "cryptocurrency") return false;
      if (!normalizedQuery) return true;
      return (
        c.name_en.toLowerCase().includes(normalizedQuery) ||
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.symbol.toLowerCase().includes(normalizedQuery)
      );
    })
    .toSorted((a, b) => {
      if (sortMode === "gainers") return b.change_percent - a.change_percent;
      if (sortMode === "losers") return a.change_percent - b.change_percent;
      if (sortMode === "price") return b.price - a.price;
      return 0;
    });

  return (
    <div ref={pageRef} className="min-h-screen bg-background flex flex-col">
      <MarketTicker currencies={currencies} onSelect={setSelectedCurrency} />

      <div className="mx-auto w-full max-w-[1320px] flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-10">
        <OfflineIndicator />

        {/* Clean Architectural Header & Unified Command Bar */}
        <header className="mb-6 md:mb-7 space-y-4">
          {/* Row 1: Wordmark + live clock | compact utility cluster */}
          <div className="masthead-enter flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight leading-none text-foreground">
                Cheghad???
              </h1>
              {tehranTime && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground tabular-nums shrink-0"
                  title="Tehran local time"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span>{tehranTime}</span>
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-1 shrink-0">
              <PWAInstallButton />
              <ThemeToggle />
            </div>
          </div>

          {/* Row 2: Unified control bar — category tabs + integrated search + custom sort */}
          <div className="masthead-enter flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-3 md:rounded-2xl md:border md:border-border md:bg-card md:p-1.5">
            <div
              role="tablist"
              aria-label="Filter asset category"
              className="relative flex md:inline-flex shrink-0 items-center rounded-xl bg-secondary/80 p-1 overflow-x-auto max-w-full"
            >
              <span
                ref={tabPillRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-foreground"
              />
              {TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabBtnRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (sortMode !== "featured") setSortMode("featured");
                    }}
                    className={cn(
                      "relative z-10 flex-1 md:flex-none px-4 py-1.5 text-sm font-medium rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                      selected
                        ? "text-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-1.5 py-1 md:flex-1 md:max-w-md md:border-0 md:bg-transparent md:p-0 md:pr-1">
              <div className="relative flex-1 min-w-0">
                <MagnifyingGlassIcon
                  weight="bold"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search assets…"
                  aria-label="Search currencies, gold, or crypto"
                  className="h-8 w-full rounded-lg bg-transparent md:bg-secondary/60 pl-8 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-search-cancel-button]:hidden"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <XIcon weight="bold" className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none hidden sm:inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 h-4.5 min-w-4.5 px-1 rounded bg-background/80 border border-border text-[10px] font-medium text-muted-foreground">
                    /
                  </kbd>
                )}
              </div>

              <span className="h-5 w-px bg-border shrink-0" aria-hidden="true" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Sort assets"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>
                      {SORT_OPTIONS.find((o) => o.id === sortMode)?.label}
                    </span>
                    <CaretDownIcon weight="bold" className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="min-w-[160px] rounded-xl border-border bg-card p-1"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <DropdownMenuItem
                      key={opt.id}
                      onClick={() => setSortMode(opt.id)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer"
                    >
                      <span>{opt.label}</span>
                      {sortMode === opt.id && (
                        <CheckIcon weight="bold" className="h-3.5 w-3.5 text-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {fetchError && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive flex items-center justify-between gap-4"
          >
            <span>
              Could not refresh prices.{" "}
              {currencies.length > 0
                ? "Showing last loaded data."
                : "Check your connection and try again."}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={isLoading}
              onClick={() => void fetchCurrencyData(true)}
              className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
            >
              {isLoading ? "Retrying…" : "Retry"}
            </Button>
          </div>
        )}

        <main role="main">
          <CurrencyGrid
            allCurrencies={currencies}
            currencies={filteredCurrencies}
            heroSymbol={heroSymbol}
            heroHistory={heroHistoryMap[heroSymbol] ?? []}
            onCurrencySelect={setSelectedCurrency}
            onClearSearch={() => setSearchQuery("")}
            activeTab={activeTab}
            searchQuery={searchQuery}
            sortMode={sortMode}
          />
        </main>

        <CurrencyDrawer
          currency={selectedCurrency}
          isOpen={!!selectedCurrency}
          onClose={() => setSelectedCurrency(null)}
        />
        {/* Sculpted Bento Footer */}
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
      </div>
    </div>
  );
}
