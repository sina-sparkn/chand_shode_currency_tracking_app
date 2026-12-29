"use client";

import { useState, useRef, type ChangeEvent } from "react";
import type { CurrencyData } from "@/lib/currencies";
import { formatAmountInput, formatPrice, parseConverterAmount } from "@/lib/format";
import { ArrowsLeftRightIcon, CaretDownIcon } from "@phosphor-icons/react";

interface QuickConverterProps {
  currencies: CurrencyData[];
}

const CONVERT_SYMBOLS = [
  "USD",
  "EUR",
  "GBP",
  "AED",
  "USDT_IRT",
  "IR_GOLD_18K",
  "IR_COIN_EMAMI",
  "BTC",
];

const SHORT_LABELS: Record<string, string> = {
  IR_GOLD_18K: "Gold 18K",
  IR_COIN_EMAMI: "Emami",
  USDT_IRT: "USDT",
};

function AssetSelect({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: string;
  options: CurrencyData[];
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div className="relative shrink-0">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="appearance-none rounded-xl bg-white/20 hover:bg-white/26 transition-colors pl-2.5 pr-7 py-1.5 text-xs font-semibold text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white [&>option]:text-[#0e1629]"
      >
        {options.map((o) => (
          <option key={o.symbol} value={o.symbol}>
            {SHORT_LABELS[o.symbol] ?? o.symbol}
          </option>
        ))}
      </select>
      <CaretDownIcon
        weight="bold"
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/85"
        aria-hidden="true"
      />
    </div>
  );
}

export function QuickConverter({ currencies }: QuickConverterProps) {
  const [amount, setAmount] = useState("100");
  const [symbol, setSymbol] = useState("USD");
  const [toToman, setToToman] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const rawValue = input.value;
    const cursor = input.selectionStart ?? rawValue.length;
    const significantBefore = rawValue
      .slice(0, cursor)
      .replace(/[,٬\s\u00a0]/g, "").length;
    const formatted = formatAmountInput(rawValue);
    setAmount(formatted);

    // Keep caret on the same digit when commas are inserted or removed.
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el || document.activeElement !== el) return;
      let pos = 0;
      let seen = 0;
      while (pos < formatted.length && seen < significantBefore) {
        if (formatted[pos] !== ",") seen += 1;
        pos += 1;
      }
      el.setSelectionRange(pos, pos);
    });
  };

  const options = CONVERT_SYMBOLS.map((s) =>
    currencies.find((c) => c.symbol === s)
  ).filter((c): c is CurrencyData => !!c);

  const asset = options.find((c) => c.symbol === symbol) ?? options[0];
  const usdRate = currencies.find((c) => c.symbol === "USD")?.price ?? 0;

  if (!asset) return null;

  const unitPriceInToman =
    asset.unit === "تومان" ? asset.price : asset.price * usdRate;
  const parsed = parseConverterAmount(amount);
  const result =
    parsed === null || unitPriceInToman <= 0
      ? 0
      : toToman
      ? parsed * unitPriceInToman
      : parsed / unitPriceInToman;

  const formattedResult = toToman
    ? Math.round(result).toLocaleString("en-US")
    : formatPrice(result);

  return (
    <div className="bento-item w-full rounded-[24px] p-5 flex flex-col justify-between bg-[var(--cobalt-bg)] text-[var(--cobalt-fg)] h-full min-h-[168px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Quick convert</span>
        <button
          type="button"
          onClick={() => setToToman((prev) => !prev)}
          aria-label="Swap conversion direction"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowsLeftRightIcon weight="bold" className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2 rounded-2xl bg-white/15 p-1.5 pl-3 focus-within:ring-2 focus-within:ring-white/60">
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            aria-label={toToman ? "Asset amount" : "Toman amount"}
            className="w-full min-w-0 bg-transparent text-lg font-semibold text-white placeholder:text-white/50 tabular-nums focus:outline-none"
          />
          {toToman ? (
            <AssetSelect
              value={asset.symbol}
              options={options}
              onChange={setSymbol}
              ariaLabel="Choose asset"
            />
          ) : (
            <span className="shrink-0 rounded-xl bg-white/20 px-2.5 py-1.5 text-xs font-semibold">
              Toman
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-xs text-[var(--cobalt-muted)]">
            {toToman ? (
              "Equals"
            ) : (
              <AssetSelect
                value={asset.symbol}
                options={options}
                onChange={setSymbol}
                ariaLabel="Choose target asset"
              />
            )}
          </span>
          <span className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight tabular-nums truncate">
            {formattedResult}
            {toToman ? (
              <span className="ml-1 text-xs font-medium text-[var(--cobalt-muted)]">
                Toman
              </span>
            ) : null}
          </span>
        </div>
      </div>
    </div>
  );
}
