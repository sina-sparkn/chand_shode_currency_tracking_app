"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useLayoutEffect,
  type PointerEvent as ReactPointerEvent,
} from "react";
import dynamic from "next/dynamic";
import * as Dialog from "@radix-ui/react-dialog";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { ChartPoint, CurrencyData } from "@/lib/currencies";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { AssetIcon } from "./asset-icon";
import { formatPrice, getUnitHint } from "./currency-tile";

gsap.registerPlugin(useGSAP);

const CurrencyChart = dynamic(
  () => import("./currency-chart").then((m) => m.CurrencyChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-60 rounded-2xl bg-secondary/45 animate-pulse flex items-center justify-center gap-2 text-sm text-muted-foreground mx-2 sm:mx-0">
        <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        Loading chart…
      </div>
    ),
  }
);

interface CurrencyDrawerProps {
  currency: CurrencyData | null;
  isOpen: boolean;
  onClose: () => void;
}

type TimeFilter = "1D" | "1W" | "1M" | "1Y" | "5Y" | "All";

const TIME_FILTER_DAYS: Record<TimeFilter, number> = {
  "1D": 1,
  "1W": 7,
  "1M": 30,
  "1Y": 365,
  "5Y": 1825,
  All: 3650,
};

const TIME_FILTERS: TimeFilter[] = ["1D", "1W", "1M", "1Y", "5Y", "All"];

export function CurrencyDrawer({
  currency,
  isOpen,
  onClose,
}: CurrencyDrawerProps) {
  const [selectedTimeFilter, setSelectedTimeFilter] =
    useState<TimeFilter>("1Y");
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [chartSource, setChartSource] = useState<string | null>(null);
  const [chartOffline, setChartOffline] = useState(false);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [hoveredPrice, setHoveredPrice] = useState<number | null>(null);

  const backdropRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const filterBtnRefs = useRef<Partial<Record<TimeFilter, HTMLButtonElement | null>>>({});
  const pillReadyRef = useRef(false);
  const closingRef = useRef(false);

  // Drag state stored in refs so pointermove stays at locked 60/120fps without React re-renders.
  const dragRef = useRef<{
    active: boolean;
    startY: number;
    lastY: number;
    lastTime: number;
    offset: number;
    velocity: number;
  }>({ active: false, startY: 0, lastY: 0, lastTime: 0, offset: 0, velocity: 0 });

  const animateClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!sheet || reduce) {
      closingRef.current = false;
      onClose();
      return;
    }
    const tl = gsap.timeline({
      onComplete: () => {
        closingRef.current = false;
        onClose();
      },
    });
    tl.to(
      sheet,
      { y: sheet.offsetHeight || 600, duration: 0.28, ease: "power3.in" },
      0
    );
    if (backdrop) {
      tl.to(backdrop, { opacity: 0, duration: 0.24, ease: "power2.in" }, 0);
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen && currency) {
      closingRef.current = false;
    }
  }, [isOpen, currency]);

  // Smooth slide-up entrance when sheet opens
  useGSAP(
    () => {
      if (!isOpen || !currency || !sheetRef.current) return;
      const sheet = sheetRef.current;
      const backdrop = backdropRef.current;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        gsap.set(sheet, { y: 0 });
        if (backdrop) gsap.set(backdrop, { opacity: 1 });
        return;
      }
      gsap.fromTo(
        sheet,
        { y: "100%" },
        { y: 0, duration: 0.38, ease: "power3.out", clearProps: "transform" }
      );
      if (backdrop) {
        gsap.fromTo(
          backdrop,
          { opacity: 0 },
          { opacity: 1, duration: 0.26, ease: "power2.out" }
        );
      }
    },
    { dependencies: [isOpen, currency?.symbol] }
  );

  // Glide the active timeframe pill smoothly
  useLayoutEffect(() => {
    if (!isOpen || !currency) return;
    const btn = filterBtnRefs.current[selectedTimeFilter];
    const pill = pillRef.current;
    if (!btn || !pill) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!pillReadyRef.current || reduce) {
      pillReadyRef.current = true;
      gsap.set(pill, { x: btn.offsetLeft, width: btn.offsetWidth });
      return;
    }
    gsap.to(pill, {
      x: btn.offsetLeft,
      width: btn.offsetWidth,
      duration: 0.3,
      ease: "power3.out",
      overwrite: "auto",
    });
  }, [selectedTimeFilter, isOpen, currency]);

  useEffect(() => {
    if (!isOpen) pillReadyRef.current = false;
  }, [isOpen]);

  const symbol = currency?.symbol ?? null;

  // Fetch historical OHLC data (keyed by symbol so live price ticks don't refetch chart)
  useEffect(() => {
    if (!symbol || !isOpen) return;
    let cancelled = false;

    const fetchChartData = async () => {
      setIsLoadingChart(true);
      setHoveredPrice(null);
      try {
        const response = await fetch(
          `/api/currencies/${encodeURIComponent(symbol)}/history?days=${TIME_FILTER_DAYS[selectedTimeFilter]}`
        );
        if (!response.ok) throw new Error(`API request failed: ${response.status}`);
        const data = await response.json();
        const transformed: ChartPoint[] = Array.isArray(data)
          ? data.filter((entry: ChartPoint) => entry.price > 0 && entry.time)
          : [];
        if (!cancelled) {
          setChartData(transformed);
          setChartSource(response.headers.get("X-Data-Source"));
          setChartOffline(response.headers.get("X-Offline-Cache") === "true");
        }
      } catch (error) {
        console.error("Failed to fetch chart data:", error);
        if (!cancelled) {
          setChartData([]);
          setChartSource(null);
          setChartOffline(false);
        }
      } finally {
        if (!cancelled) setIsLoadingChart(false);
      }
    };

    void fetchChartData();
    return () => {
      cancelled = true;
    };
  }, [symbol, selectedTimeFilter, isOpen]);

  const handleHover = useCallback((price: number | null) => {
    setHoveredPrice((prev) => (prev === price ? prev : price));
  }, []);

  // Drag-down gesture handlers (tracks pointer 1:1 via GSAP, flick or pull to dismiss)
  const onDragStart = (e: ReactPointerEvent<HTMLElement>) => {
    if (closingRef.current) return;
    if ((e.target as HTMLElement).closest("button")) return;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      offset: 0,
      velocity: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag.active || !sheetRef.current) return;
    const now = performance.now();
    const dt = Math.max(now - drag.lastTime, 1);
    const dy = e.clientY - drag.startY;
    drag.velocity = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const offset = dy >= 0 ? dy : dy * 0.16;
    drag.offset = offset;
    gsap.set(sheetRef.current, { y: offset });

    if (backdropRef.current && dy >= 0) {
      const h = sheetRef.current.offsetHeight || 500;
      const progress = Math.min(dy / (h * 0.75), 1);
      gsap.set(backdropRef.current, { opacity: 1 - progress });
    }
  };

  const onDragEnd = () => {
    const drag = dragRef.current;
    if (!drag.active || !sheetRef.current) return;
    drag.active = false;

    const shouldClose = drag.offset > 110 || drag.velocity > 0.55;
    if (shouldClose) {
      animateClose();
      return;
    }

    gsap.to(sheetRef.current, {
      y: 0,
      duration: 0.34,
      ease: "power3.out",
      clearProps: "transform",
    });
    if (backdropRef.current) {
      gsap.to(backdropRef.current, {
        opacity: 1,
        duration: 0.24,
        ease: "power2.out",
      });
    }
  };

  const isToman = currency?.unit === "تومان";
  const roundedPct = currency ? Number(currency.change_percent.toFixed(2)) : 0;
  const isUp = roundedPct > 0;
  const isDown = roundedPct < 0;
  const displayPrice = hoveredPrice ?? currency?.price ?? 0;

  const hasRange = chartData.length >= 2;
  const firstPt = hasRange ? chartData[0] : null;
  const lastPt = hasRange ? chartData[chartData.length - 1] : null;
  const rangePct =
    firstPt && lastPt
      ? ((lastPt.price - firstPt.price) / firstPt.price) * 100
      : null;
  const rangePositive = rangePct === null ? !isDown : rangePct >= 0;

  const periodHigh = hasRange
    ? Math.max(...chartData.map((p) => p.high || p.price))
    : null;
  const periodLow = hasRange
    ? Math.min(...chartData.map((p) => p.low || p.price))
    : null;

  return (
    <Dialog.Root
      open={isOpen && !!currency}
      onOpenChange={(open) => {
        if (!open) animateClose();
      }}
    >
      <Dialog.Portal>
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <Dialog.Overlay
            ref={backdropRef}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <Dialog.Content
            ref={sheetRef}
            onEscapeKeyDown={(e) => {
              e.preventDefault();
              animateClose();
            }}
            onPointerDownOutside={(e) => {
              e.preventDefault();
              animateClose();
            }}
            className="relative z-10 w-full max-w-[760px] max-h-[88vh] flex flex-col rounded-t-[30px] bg-card border-t border-x border-border shadow-2xl overflow-hidden will-change-transform focus:outline-none"
          >
            {currency && (
              <>
                {/* Drag handle + header zone (swipe down here to dismiss) */}
                <div
                  onPointerDown={onDragStart}
                  onPointerMove={onDragMove}
                  onPointerUp={onDragEnd}
                  onPointerCancel={onDragEnd}
                  className="touch-none select-none cursor-grab active:cursor-grabbing px-5 sm:px-7 pt-2.5 pb-4"
                >
                  <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-border" />

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AssetIcon currency={currency} size="md" priority />
                      <div className="min-w-0">
                        <Dialog.Title className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground leading-tight truncate">
                          {currency.name_en}
                        </Dialog.Title>
                        <Dialog.Description className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <span lang="fa" dir="rtl">{currency.name}</span>
                          <span dir="ltr">{getUnitHint(currency)}</span>
                        </Dialog.Description>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={animateClose}
                      aria-label="Close details"
                      className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <XIcon weight="bold" className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-3 flex-wrap">
                    <div className="font-[family-name:var(--font-display)] text-4xl sm:text-[46px] font-extrabold tracking-tight leading-none text-foreground tabular-nums flex items-baseline gap-2">
                      <span>
                        {!isToman ? "$" : ""}
                        {formatPrice(displayPrice, !isToman)}
                      </span>
                      {isToman && (
                        <span className="text-sm font-medium text-muted-foreground font-sans">
                          Toman
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full",
                          isUp && "bg-success/12 text-success",
                          isDown && "bg-destructive/12 text-destructive",
                          !isUp && !isDown && "bg-secondary text-muted-foreground"
                        )}
                      >
                        {isUp ? (
                          <ArrowUpRightIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : isDown ? (
                          <ArrowDownRightIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <MinusIcon weight="bold" className="h-3 w-3" aria-hidden="true" />
                        )}
                        {isUp ? "+" : ""}
                        {roundedPct.toFixed(2)}% today
                      </span>

                      {rangePct !== null && !isLoadingChart && (
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full",
                            rangePct >= 0
                              ? "bg-success/12 text-success"
                              : "bg-destructive/12 text-destructive"
                          )}
                        >
                          {selectedTimeFilter} {rangePct > 0 ? "+" : ""}
                          {rangePct.toFixed(2)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Scrollable chart + controls body */}
                <div
                  ref={scrollRef}
                  className="overflow-y-auto px-5 sm:px-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5"
                >
                  <div className="-mx-2 sm:mx-0">
                    {isLoadingChart && (
                      <div className="h-60 rounded-2xl bg-secondary/45 animate-pulse flex items-center justify-center gap-2 text-sm text-muted-foreground mx-2 sm:mx-0">
                        <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        Loading history…
                      </div>
                    )}

                    {!isLoadingChart && chartData.length > 0 && (
                      <CurrencyChart
                        isPositive={rangePositive}
                        data={chartData}
                        isLoading={false}
                        onHover={handleHover}
                      />
                    )}

                    {!isLoadingChart && chartData.length === 0 && (
                      <div className="h-60 rounded-2xl border border-dashed border-border bg-secondary/25 flex flex-col items-center justify-center text-center px-4 mx-2 sm:mx-0">
                        <p className="text-sm font-medium text-foreground">
                          No history available for this range
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Try another window below.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Full-width gliding timeframe switcher */}
                  <div className="relative flex items-center rounded-full bg-secondary/80 p-1">
                    <span
                      ref={pillRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-foreground"
                    />
                    {TIME_FILTERS.map((filter) => {
                      const active = selectedTimeFilter === filter;
                      return (
                        <button
                          key={filter}
                          ref={(el) => {
                            filterBtnRefs.current[filter] = el;
                          }}
                          type="button"
                          onClick={() => setSelectedTimeFilter(filter)}
                          disabled={isLoadingChart}
                          className={cn(
                            "relative z-10 flex-1 py-1.5 text-xs font-semibold rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                            active
                              ? "text-background"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {filter}
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact single-row hairline OHLC strip */}
                  {hasRange && !isLoadingChart && (
                    <div className="grid grid-cols-4 divide-x divide-border border-y border-border py-3">
                      {[
                        { label: "Open", value: firstPt?.open || firstPt?.price || 0 },
                        { label: "High", value: periodHigh ?? 0 },
                        { label: "Low", value: periodLow ?? 0 },
                        { label: "Close", value: lastPt?.price ?? 0 },
                      ].map((stat) => (
                        <div key={stat.label} className="px-2 first:pl-0 last:pr-0">
                          <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                          <p className="mt-0.5 text-xs sm:text-sm font-bold text-foreground tabular-nums truncate">
                            {!isToman ? "$" : ""}
                            {formatPrice(stat.value, !isToman)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Subtle metadata footer */}
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span>Updated {currency.date} {currency.time} Tehran</span>
                    <span>
                      {chartData.length > 0
                        ? chartOffline
                          ? "Offline cache"
                          : chartSource === "iran-market"
                          ? "Iran Market"
                          : "TGJU"
                        : "No source"}
                    </span>
                  </div>
                </div>
              </>
            )}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
