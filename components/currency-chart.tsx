"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@/components/ui/chart";

gsap.registerPlugin(useGSAP);

interface CurrencyChartProps {
  data: Array<{ time: string; price: number }>;
  isLoading: boolean;
  isPositive: boolean;
  onHover?: (price: number | null) => void;
}

const chartConfig = {
  price: {
    label: "Price",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

interface TooltipPayloadItem {
  dataKey?: string | number;
  name?: string;
  value?: number;
  payload: { time: string; price: number };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  onHover?: (price: number | null) => void;
}

function CustomTooltipWithHover({ active, payload, onHover }: CustomTooltipProps) {
  const hovered = active && payload && payload.length > 0 ? payload[0].payload.price : null;

  useEffect(() => {
    onHover?.(hovered);
  }, [hovered, onHover]);

  if (!active || !payload || !payload.length) {
    return null;
  }

  const timeData = payload[0]?.payload?.time;
  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
      ? `${dateString}T00:00:00`
      : dateString;
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return dateString.split("T")[0] || dateString;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs">
      <div className="font-medium text-foreground">{formatDate(timeData)}</div>
      <div className="mt-1 space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">{item.name || "Price"}</span>
            <span className="font-semibold text-foreground tabular-nums">
              {item.value?.toLocaleString("en-US", { maximumFractionDigits: 6 })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CurrencyChart({
  data,
  isLoading,
  isPositive,
  onHover,
}: CurrencyChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const chartKey = `${data[0]?.time ?? ""}-${data[data.length - 1]?.time ?? ""}-${data.length}`;

  // Composited clip-path sweep replaces Recharts' choppy default 1500ms path animation.
  useGSAP(
    () => {
      const plot = wrapRef.current?.querySelector<HTMLElement>(".chart-sweep");
      if (!plot || data.length === 0) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(plot, { clipPath: "inset(0 0% 0 0)" });
        return;
      }
      gsap.fromTo(
        plot,
        { clipPath: "inset(0 100% 0 0)", opacity: 0.7 },
        {
          clipPath: "inset(0 0% 0 0)",
          opacity: 1,
          duration: 0.55,
          ease: "power3.out",
          clearProps: "clipPath,opacity",
        }
      );
    },
    { scope: wrapRef, dependencies: [chartKey] }
  );

  if (isLoading) {
    return <Skeleton className="h-60 w-full rounded-2xl bg-secondary" />;
  }

  const strokeColor = isPositive ? "var(--success)" : "var(--destructive)";

  return (
    <div ref={wrapRef} className="w-full" onMouseLeave={() => onHover?.(null)}>
      <div className="chart-sweep">
        <ChartContainer config={chartConfig} className="h-60 w-full">
          <AreaChart
            accessibilityLayer
            data={data}
            margin={{ left: 0, right: 12, top: 8, bottom: 8 }}
          >
            <XAxis
              dataKey="time"
              tickLine={false}
              axisLine={false}
              minTickGap={44}
              padding={{ left: 8, right: 8 }}
              tickFormatter={(v: string) => {
                const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v);
                if (isNaN(d.getTime())) return v;
                return d.toLocaleDateString("en-US", {
                  month: "short",
                  day: data.length <= 60 ? "numeric" : undefined,
                  year: data.length > 60 ? "2-digit" : undefined,
                });
              }}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              domain={["auto", "auto"]}
              tickFormatter={(v: number) =>
                v >= 1_000_000
                  ? `${(v / 1_000_000).toFixed(1)}M`
                  : v >= 1_000
                  ? `${(v / 1_000).toFixed(0)}k`
                  : String(v)
              }
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <ChartTooltip
              isAnimationActive={false}
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={<CustomTooltipWithHover onHover={onHover} />}
            />
            <defs>
              <linearGradient id="drawerChartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.22} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              dataKey="price"
              type="monotone"
              fill="url(#drawerChartFill)"
              stroke={strokeColor}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 4, fill: strokeColor, strokeWidth: 0 }}
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </div>
  );
}
