import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  parseAllowedDays,
  parseNum,
  parseTgjuLive,
  parseTgjuHistory,
  parseIranMarketLive,
  parseIranMarketHistory,
  parseFullIranMarketHistory,
  trimToDays,
  downsamplePoints,
  hasCoreSymbols,
  mergeLiveCurrencies,
  isSnapshotStale,
  serializeQuotes,
  hydrateQuotes,
  quoteSignature,
  SYMBOLS,
} from "../lib/currencies";
import {
  formatAmountInput,
  formatPrice,
  normalizeNumericInput,
  parseConverterAmount,
} from "../lib/format";
import { checkRateLimit, resetRateLimits } from "../lib/rate-limit";

const NOW_MS = Date.parse("2026-12-27T18:00:00Z");

test("parseNum handles commas and rejects garbage", () => {
  assert.equal(parseNum("2,857,700"), 2857700);
  assert.equal(parseNum("3,638.64"), 3638.64);
  assert.equal(parseNum(42.5), 42.5);
  assert.equal(parseNum("-"), null);
  assert.equal(parseNum(""), null);
  assert.equal(parseNum("12abc"), null);
  assert.equal(parseNum(null), null);
  assert.equal(parseNum(undefined), null);
  assert.equal(parseNum(NaN), null);
  assert.equal(parseNum(Infinity), null);
});

test("parseAllowedDays enforces strict allowlist", () => {
  assert.equal(parseAllowedDays(undefined), 365);
  assert.equal(parseAllowedDays(null), 365);
  assert.equal(parseAllowedDays(""), 365);
  for (const d of [1, 7, 30, 365, 1825, 3650]) {
    assert.equal(parseAllowedDays(String(d)), d);
  }
  for (const bad of ["2", "14", "99", "0", "-5", "30.5", "abc", "99999"]) {
    assert.equal(parseAllowedDays(bad), null);
  }
});

test("parseTgjuLive validates price > 0, timestamps, and applies dt sign", () => {
  const result = parseTgjuLive(
    {
      current: {
        price_dollar_rl: { p: "2,857,700", d: "4,300", dp: 0.15, dt: "low", ts: "2026-12-27 19:59:57" },
        price_eur: { p: "bad", d: "0", dp: 0, dt: "", ts: "2026-12-27 19:59:57" },
        price_gbp: { p: "0", d: "0", dp: 0, dt: "", ts: "2026-12-27 19:59:57" },
        price_aed: { p: "700,000", d: "0", dp: 0, dt: "", ts: "2018-01-01 00:00:00" },
        price_cad: { p: "2,000,000", d: "0", dp: 0, dt: "", ts: "2030-01-01 00:00:00" },
        ons: { p: "3,638.64", d: "10.50", dp: 0.29, dt: "high", ts: "2026-12-25 00:00:00" },
        "crypto-bitcoin": { p: "50,272.65", d: "857.74", dp: 1.74, dt: "", ts: "2026-12-27 20:52:46" },
      },
    },
    NOW_MS
  );

  const bySym = new Map(result.map((x) => [x.symbol, x]));
  assert.equal(bySym.has("EUR"), false);
  assert.equal(bySym.has("GBP"), false);
  assert.equal(bySym.has("AED"), false);
  assert.equal(bySym.has("CAD"), false);
  assert.equal(bySym.get("USD")?.price, 285770);
  assert.equal(bySym.get("USD")?.change_value, -430);
  assert.equal(bySym.get("USD")?.change_percent, -0.15);
  assert.equal(bySym.get("USD")?.date, "2026-12-27");
  assert.equal(bySym.get("USD")?.time, "19:59");
  assert.equal(bySym.get("XAUUSD")?.price, 3638.64);
  assert.equal(bySym.get("BTC")?.price, 50272.65);
  assert.equal(bySym.get("BTC")?.change_value, 0);
});

test("parseIranMarketLive validates schema and rejects implausible jumps", () => {
  const live = parseIranMarketLive(
    {
      data: {
        categories: {
          currency: [
            {
              symbol: "USD_IRR_FREE",
              price: 285770,
              change: -430,
              change_pct: -0.15,
              timestamp_tehran: "2026-12-27T19:59:57+03:30",
            },
            {
              symbol: "EUR_IRR_FREE",
              price: 300000,
              change: 299000,
              change_pct: 99,
              timestamp_tehran: "2026-12-27T19:59:57+03:30",
            },
            {
              symbol: "GBP_IRR_FREE",
              price: -100,
              change: 0,
              change_pct: 0,
              timestamp_tehran: "2026-12-27T19:59:57+03:30",
            },
          ],
        },
      },
    },
    NOW_MS
  );
  assert.equal(live.length, 1);
  assert.equal(live[0].symbol, "USD");
});

test("mergeLiveCurrencies merges per symbol and tracks combined source", () => {
  const baseTs = Math.floor(NOW_MS / 1000) - 60;
  const makeEntry = (symbol: string, price: number) => ({
    ...SYMBOLS[symbol],
    symbol,
    price,
    change_value: 0,
    change_percent: 0,
    date: "2026-12-27",
    time: "21:29",
    time_unix: baseTs,
  });

  const merged = mergeLiveCurrencies(
    [makeEntry("USD", 285000)],
    [makeEntry("USD", 999999), makeEntry("EUR", 300000)],
    NOW_MS
  );
  assert.equal(merged.source, "tgju+iran-market");
  assert.equal(merged.data.find((x) => x.symbol === "USD")?.price, 285000);
  assert.equal(merged.data.find((x) => x.symbol === "EUR")?.price, 300000);
  assert.equal(hasCoreSymbols(merged.data), false);
  assert.equal(isSnapshotStale(merged.data, "iran-market", NOW_MS), true);
  assert.equal(isSnapshotStale([makeEntry("USD", 285000)], "tgju", NOW_MS), false);
});

test("parseTgjuHistory reverses rows, validates high >= low, and scales IRR", () => {
  const pts = parseTgjuHistory(
    {
      data: [
        ["2,887,800", "2,861,000", "2,891,000", "2,862,000", "", "", "2026/12/26", "1405/10/05"],
        ["2,899,400", "2,905,000", "2,887,000", "2,897,100", "", "", "2026/12/25", "1405/10/04"], // high < low
        ["2,899,400", "2,887,000", "2,905,000", "2,897,100", "", "", "2026/12/24", "1405/10/03"],
        ["0", "0", "0", "0", "", "", "2026/12/23", "1405/10/02"],
      ],
    },
    SYMBOLS.USD,
    30,
    NOW_MS
  );
  assert.equal(pts.length, 2);
  assert.equal(pts[0].time, "2026-12-24");
  assert.equal(pts[1].time, "2026-12-26");
  assert.equal(pts[1].price, 286200);
});

test("parseFullIranMarketHistory rejects isolated >5x outlier spikes", () => {
  const pts = parseFullIranMarketHistory(
    {
      data: [
        { t_tehran: "2026-12-20T00:00:00+03:30", open: 100, low: 95, high: 105, close: 100, volume: 1 },
        { t_tehran: "2026-12-21T00:00:00+03:30", open: 900, low: 850, high: 950, close: 900, volume: 1 },
        { t_tehran: "2026-12-22T00:00:00+03:30", open: 102, low: 98, high: 106, close: 104, volume: 1 },
      ],
    },
    NOW_MS
  );
  assert.deepEqual(pts.map((p) => p.price), [100, 104]);
});

test("parseIranMarketHistory trims and downsamples long ranges", () => {
  const rows = [];
  const start = Date.parse("2024-01-01T00:00:00Z");
  for (let i = 0; i < 400; i++) {
    const dt = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
    rows.push({ t_tehran: `${dt}T00:00:00+03:30`, open: 100 + i, low: 90 + i, high: 110 + i, close: 105 + i, volume: 1 });
  }
  const full = parseIranMarketHistory({ data: rows }, 3650, Date.parse("2025-02-15T00:00:00Z"));
  assert.ok(full.length >= 12 && full.length <= 16);
  const weekly = downsamplePoints(
    rows.map((r) => ({ time: r.t_tehran.slice(0, 10), open: r.open, low: r.low, high: r.high, price: r.close, volume: 1 })),
    1825
  );
  assert.ok(weekly.length < 70 && weekly.length > 50);
});

test("trimToDays keeps at least two points for short ranges", () => {
  const pts = [
    { time: "2026-12-20", price: 1, open: 1, high: 1, low: 1, volume: 0 },
    { time: "2026-12-24", price: 2, open: 2, high: 2, low: 2, volume: 0 },
    { time: "2026-12-26", price: 3, open: 3, high: 3, low: 3, volume: 0 },
  ];
  assert.deepEqual(
    trimToDays(pts, 1, NOW_MS).map((p) => p.time),
    ["2026-12-24", "2026-12-26"]
  );
});

test("parseTgjuLive and parseIranMarketLive reject malformed payloads", () => {
  assert.throws(() => parseTgjuLive({}));
  assert.throws(() => parseIranMarketLive({}));
});

test("formatPrice keeps significant digits for micro-cap coins like SHIB", () => {
  assert.equal(formatPrice(0.000003217, true), "0.000003217");
  assert.equal(formatPrice(0.000003217), "0.000003217");
  assert.equal(formatPrice(50272.65, true), "50,272.65");
  assert.equal(formatPrice(285770), "285,770");
  assert.equal(formatPrice(0), "0");
});

test("normalizeNumericInput and parseConverterAmount accept Persian and Arabic digits", () => {
  assert.equal(normalizeNumericInput("۱۰۰"), "100");
  assert.equal(normalizeNumericInput("١٬٢٣٤٫٥"), "1234.5");
  assert.equal(parseConverterAmount("۱۰۰"), 100);
  assert.equal(parseConverterAmount("۲٫۵"), 2.5);
  assert.equal(parseConverterAmount("abc"), null);
  assert.equal(parseConverterAmount("-5"), null);
});

test("formatAmountInput adds thousands commas while preserving decimals and Persian digits", () => {
  assert.equal(formatAmountInput("100000000"), "100,000,000");
  assert.equal(formatAmountInput("۱۰۰۰۰۰۰"), "1,000,000");
  assert.equal(formatAmountInput("12345.60"), "12,345.60");
  assert.equal(formatAmountInput("1000."), "1,000.");
  assert.equal(formatAmountInput(".5"), "0.5");
  assert.equal(formatAmountInput("00123"), "123");
  assert.equal(formatAmountInput("1,234abc"), "1,234");
  assert.equal(formatAmountInput(""), "");
});

test("checkRateLimit enforces cap and resets after window", () => {
  resetRateLimits();
  assert.equal(checkRateLimit("k", 2, 10_000, 1000).allowed, true);
  assert.equal(checkRateLimit("k", 2, 10_000, 2000).allowed, true);
  const blocked = checkRateLimit("k", 2, 10_000, 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfter, 8);
  assert.equal(checkRateLimit("k", 2, 10_000, 11_001).allowed, true);
});

test("service worker avoids API precache, dead handlers, and undefined fallbacks", () => {
  const swPath = path.resolve(process.cwd(), "public/sw.js");
  const sw = fs.readFileSync(swPath, "utf8");
  assert.doesNotMatch(sw, /PRECACHE_URLS\s*=\s*\[[^\]]*\/api\//);
  assert.doesNotMatch(sw, /addEventListener\(["'](push|sync|notificationclick)["']/);
  assert.match(sw, /X-Offline-Cache/);
  assert.match(sw, /trimCache/);
  assert.match(sw, /offlineApiResponse/);
  assert.match(sw, /offlineDocumentResponse/);
  assert.match(sw, /CACHE_ASSETS/);
});

test("serializeQuotes and hydrateQuotes round-trip live quotes compactly", () => {
  const sample = parseTgjuLive(
    {
      current: {
        price_dollar_rl: { p: "2,857,700", d: "4,300", dp: 0.15, dt: "low", ts: "2026-12-27 19:59:57" },
      },
    },
    NOW_MS
  );
  const compact = serializeQuotes(sample);
  assert.equal(compact[0].length, 7);
  const hydrated = hydrateQuotes(compact);
  assert.deepEqual(hydrated, sample);
  assert.equal(quoteSignature(hydrated), quoteSignature(sample));
});
