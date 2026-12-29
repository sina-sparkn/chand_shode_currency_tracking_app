"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  type MouseEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import {
  hydrateQuotes,
  type ChartPoint,
  type CompactQuote,
  type CurrencyData,
  type DataSource,
} from "@/lib/currencies";
import { CurrencyGrid } from "@/components/currency-grid";
import { MarketTicker } from "@/components/market-ticker";
import { ThemeToggle } from "@/components/theme-toggle";
import { PWAInstallButton } from "@/components/pwa-install-button";
import { OfflineIndicator } from "@/components/offline-indicator";
import {
  CaretDownIcon,
  CheckIcon,
  MagnifyingGlassIcon,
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

const loadCurrencyDrawer = () => import("@/components/currency-drawer");
const CurrencyDrawer = dynamic(
  () => loadCurrencyDrawer().then((m) => m.CurrencyDrawer),
  { ssr: false }
);
let drawerPreloaded = false;
function preloadDrawer() {
  if (drawerPreloaded) return;
  drawerPreloaded = true;
  void loadCurrencyDrawer();
}

type TabKey = "all" | "currency" | "gold" | "crypto";
type SortMode = "featured" | "gainers" | "losers" | "price";
type DisplayedSource = DataSource | "cache" | null;

const REFRESH_INTERVAL_MS = 45_000;
const HERO_HISTORY_TTL_MS = 5 * 60_000;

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
  initialQuotes: CompactQuote[];
  initialHeroHistory?: Record<string, ChartPoint[]>;
  initialError?: boolean;
  initialSource?: DataSource | null;
  footer: ReactNode;
}

const EMPTY_HERO_HISTORY: Record<string, ChartPoint[]> = {};

export function CurrencyDashboard({
  initialQuotes,
  initialHeroHistory = EMPTY_HERO_HISTORY,
  initialError = false,
  initialSource = null,
  footer,
}: CurrencyDashboardProps) {
  const initialCurrencies = useMemo(() => hydrateQuotes(initialQuotes), [initialQuotes]);
  const [currencies, setCurrencies] = useState<CurrencyData[]>(initialCurrencies);
  const [heroHistoryMap, setHeroHistoryMap] =
    useState<Record<string, ChartPoint[]>>(initialHeroHistory);
  const [heroHistoryError, setHeroHistoryError] = useState<Record<string, boolean>>({});
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(initialCurrencies.length === 0 && !initialError);
  const [fetchError, setFetchError] = useState(initialError);
  const [dataSource, setDataSource] = useState<DisplayedSource>(initialSource);
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [sortMode, setSortMode] = useState<SortMode>("featured");
  const [searchQuery, setSearchQuery] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);
  const heroFetchedAtRef = useRef<Record<string, number>>({});
  const inFlightRef = useRef(false);

  const heroSymbol = HERO_BY_TAB[activeTab];
  const selectedCurrency =
    selectedSymbol !== null
      ? currencies.find((c) => c.symbol === selectedSymbol) ?? null
      : null;

  const fetchCurrencyData = useCallback(async (showLoading = true) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (showLoading) setIsLoading(true);
    try {
      const response = await fetch("/api/currencies", { cache: "no-store" });
      const fromOfflineCache = response.headers.get("X-Offline-Cache") === "true";
      const headerSource = response.headers.get("X-Data-Source") as DataSource | null;

      if (!response.ok) {
        if (fromOfflineCache) {
          setDataSource("cache");
        }
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Empty currency response");
      }

      setCurrencies(data);
      if (fromOfflineCache) {
        setDataSource("cache");
        setFetchError(true);
      } else {
        setDataSource(headerSource ?? "tgju");
        setFetchError(false);
      }
    } catch (error) {
      console.error("Failed to fetch currency data:", error);
      setFetchError(true);
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }, []);

  // Single delegated click handler avoids attaching 48+ per-card click closures.
  const handleDelegatedSelect = useCallback((e: MouseEvent<HTMLElement>) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-symbol]");
    const sym = target?.dataset.symbol;
    if (sym) setSelectedSymbol(sym);
  }, []);

  const handleDelegatedPreload = useCallback((e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement | null)?.closest("[data-symbol]")) {
      preloadDrawer();
    }
  }, []);

  // Handle manifest shortcuts (?category=currency|gold|crypto&refresh=true).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get("category");
    const shouldRefresh = params.get("refresh") === "true";

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (category === "currency" || category === "gold" || category === "crypto") {
      timer = setTimeout(() => setActiveTab(category), 0);
    }
    if (shouldRefresh || category) {
      params.delete("category");
      params.delete("refresh");
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Refetch immediately on mount, on reconnect, on tab focus, and every 45s while visible.
  useEffect(() => {
    const initial = setTimeout(() => {
      for (const sym of Object.keys(initialHeroHistory)) {
        if (heroFetchedAtRef.current[sym] === undefined) {
          heroFetchedAtRef.current[sym] = Date.now();
        }
      }
      void fetchCurrencyData(false);
    }, 0);

    const onOnline = () => {
      void fetchCurrencyData(false);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void fetchCurrencyData(false);
      }
    };

    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void fetchCurrencyData(false);
      }
    }, REFRESH_INTERVAL_MS);

    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchCurrencyData, initialHeroHistory]);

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

  // Fetch hero sparkline lazily and refresh when older than TTL.
  useEffect(() => {
    const lastFetched = heroFetchedAtRef.current[heroSymbol] ?? 0;
    const hasPoints = (heroHistoryMap[heroSymbol]?.length ?? 0) >= 2;
    if (hasPoints && Date.now() - lastFetched < HERO_HISTORY_TTL_MS) return;

    let cancelled = false;
    fetch(`/api/currencies/${encodeURIComponent(heroSymbol)}/history?days=30`)
      .then((res) => {
        if (!res.ok) throw new Error(`History failed: ${res.status}`);
        return res.json();
      })
      .then((points: ChartPoint[]) => {
        if (cancelled) return;
        if (Array.isArray(points) && points.length >= 2) {
          heroFetchedAtRef.current[heroSymbol] = Date.now();
          setHeroHistoryMap((prev) => ({ ...prev, [heroSymbol]: points }));
          setHeroHistoryError((prev) => ({ ...prev, [heroSymbol]: false }));
        } else {
          setHeroHistoryError((prev) => ({ ...prev, [heroSymbol]: true }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHeroHistoryError((prev) => ({ ...prev, [heroSymbol]: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [heroSymbol, heroHistoryMap]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCurrencies = currencies
    .filter((c) => {
      // Search is universal across all categories; tabs apply only when not searching.
      if (!normalizedQuery) {
        if (activeTab === "currency" && c.category !== "currency") return false;
        if (activeTab === "gold" && c.category !== "gold") return false;
        if (activeTab === "crypto" && c.category !== "cryptocurrency") return false;
        return true;
      }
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
    <div className="min-h-screen bg-background flex flex-col">
      <div onClick={handleDelegatedSelect} onMouseOver={handleDelegatedPreload}>
        <MarketTicker currencies={currencies} />
      </div>

      <div className="mx-auto w-full max-w-[1320px] flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-10">
        <OfflineIndicator />

        <header className="mb-4">
          <div className="masthead-enter flex items-center justify-between gap-3">
            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight leading-none text-foreground">
              Cheghad???
            </h1>

            <div className="inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-1 shrink-0">
              <PWAInstallButton />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="masthead-enter sticky top-3 z-30 mb-6 md:mb-7 flex flex-col gap-2.5 rounded-2xl bg-background/85 p-1.5 backdrop-blur-md md:flex-row md:items-center md:justify-between md:gap-3 md:rounded-full md:border md:border-border md:bg-card/90 md:shadow-sm">
          <div
            role="tablist"
            aria-label="Filter asset category"
            className="relative flex md:inline-flex shrink-0 items-center rounded-xl md:rounded-full bg-secondary/80 p-1 overflow-x-auto max-w-full"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (searchQuery) setSearchQuery("");
                    if (sortMode !== "featured") setSortMode("featured");
                  }}
                  className={cn(
                    "relative z-10 flex-1 md:flex-none px-4 py-1.5 text-sm font-medium rounded-lg md:rounded-full transition-colors duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                    selected
                      ? "bg-foreground text-background"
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
                placeholder="Search all assets…"
                aria-label="Search all currencies, gold, or crypto"
                className="h-8 w-full rounded-lg md:rounded-full bg-transparent md:bg-secondary/60 pl-8 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-search-cancel-button]:hidden"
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
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg md:rounded-full px-2.5 text-xs font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

        {fetchError && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive flex items-center justify-between gap-4"
          >
            <span>
              Could not refresh live prices.{" "}
              {currencies.length > 0
                ? dataSource === "cache"
                  ? "Showing offline cached data."
                  : "Showing last loaded data."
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

        <main role="main" onClick={handleDelegatedSelect} onMouseOver={handleDelegatedPreload}>
          <CurrencyGrid
            allCurrencies={currencies}
            currencies={filteredCurrencies}
            heroSymbol={heroSymbol}
            heroHistory={heroHistoryMap[heroSymbol] ?? []}
            heroHistoryError={heroHistoryError[heroSymbol] ?? false}
            onClearSearch={() => setSearchQuery("")}
            onRetry={() => void fetchCurrencyData(true)}
            activeTab={activeTab}
            searchQuery={searchQuery}
            sortMode={sortMode}
          />
        </main>

        {selectedCurrency && (
          <CurrencyDrawer
            currency={selectedCurrency}
            isOpen
            onClose={() => setSelectedSymbol(null)}
          />
        )}

        {footer}
      </div>
    </div>
  );
}
