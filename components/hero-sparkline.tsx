"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { ChartPoint } from "@/lib/currencies";

gsap.registerPlugin(useGSAP);

interface HeroSparklineProps {
  points: ChartPoint[];
  isPositive: boolean;
  dark?: boolean;
}

export function HeroSparkline({ points, isPositive, dark = false }: HeroSparklineProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const svg = wrapRef.current?.querySelector<SVGSVGElement>(".spark-svg");
      const dot = wrapRef.current?.querySelector<HTMLSpanElement>(".spark-dot");
      if (!svg) return;

      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          if (ctx.conditions?.reduceMotion) {
            gsap.set(svg, { clipPath: "inset(0 0% 0 0)" });
            if (dot) gsap.set(dot, { scale: 1, opacity: 1 });
            return;
          }
          // Uniform horizontal clip-path sweep avoids uneven strokeDashoffset speed on non-uniform SVGs.
          gsap.fromTo(
            svg,
            { clipPath: "inset(0 100% 0 0)" },
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 0.7,
              ease: "power3.out",
              clearProps: "clipPath",
            }
          );
          if (dot) {
            gsap.fromTo(
              dot,
              { scale: 0, opacity: 0 },
              { scale: 1, opacity: 1, duration: 0.28, delay: 0.55, ease: "back.out(2)" }
            );
          }
        }
      );
      return () => mm.revert();
    },
    { scope: wrapRef, dependencies: [points] }
  );

  if (points.length < 2) {
    return (
      <div
        className={
          dark
            ? "h-28 w-full rounded-2xl bg-white/5 flex items-center justify-center text-xs text-slate-400"
            : "h-28 w-full rounded-2xl bg-secondary/50 flex items-center justify-center text-xs text-muted-foreground"
        }
      >
        Loading 30-day trend…
      </div>
    );
  }

  const width = 520;
  const height = 108;
  const padY = 10;
  const prices = points.map((p) => p.price);
  const first = prices[0];
  const last = prices[prices.length - 1];
  const periodPct = first > 0 ? ((last - first) / first) * 100 : 0;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - padY - ((p.price - min) / span) * (height - padY * 2);
    return [x, y] as const;
  });

  const lineD = coords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const areaD = `${lineD} L${width},${height} L0,${height} Z`;
  const [lastX, lastY] = coords[coords.length - 1];
  const strokeColor = dark
    ? isPositive
      ? "#34d399"
      : "#fb7185"
    : isPositive
    ? "var(--success)"
    : "var(--destructive)";
  const gradientId = `${dark ? "dk" : "lt"}-${isPositive ? "up" : "dn"}`;

  return (
    <div ref={wrapRef} className="w-full space-y-2.5">
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className={dark ? "text-[var(--hero-muted)]" : "text-muted-foreground"}>
          30-day trend
        </span>
        <span className="font-semibold" style={{ color: strokeColor }}>
          {periodPct > 0 ? "+" : ""}
          {periodPct.toFixed(2)}%
        </span>
      </div>

      <div className="relative w-full h-[108px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="spark-svg w-full h-full overflow-visible"
          role="img"
          aria-label={`30-day price trend: ${periodPct > 0 ? "+" : ""}${periodPct.toFixed(2)}%`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity={dark ? 0.3 : 0.2} />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaD} fill={`url(#${gradientId})`} />
          <path
            d={lineD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          aria-hidden="true"
          className="spark-dot pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex h-4 w-4 items-center justify-center"
          style={{
            left: `${(lastX / width) * 100}%`,
            top: `${(lastY / height) * 100}%`,
          }}
        >
          <span
            className="absolute inset-0 rounded-full opacity-35"
            style={{ backgroundColor: strokeColor }}
          />
          <span
            className="relative h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: strokeColor,
              boxShadow: `0 0 0 2px ${dark ? "var(--hero-bg)" : "var(--card)"}`,
            }}
          />
        </span>
      </div>

      <div
        className={`flex items-center justify-between text-xs tabular-nums ${
          dark ? "text-[var(--hero-muted)]" : "text-muted-foreground"
        }`}
      >
        <span>Low {min.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
        <span>High {max.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
      </div>
    </div>
  );
}
