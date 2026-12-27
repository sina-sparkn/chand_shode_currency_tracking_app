import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clampDays,
  parseNum,
  parseTgjuLive,
  parseTgjuHistory,
  parseIranMarketLive,
  parseIranMarketHistory,
  trimToDays,
  SYMBOLS,
} from "../lib/currencies.ts";

test("parseNum handles commas and invalid values", () => {
  assert.equal(parseNum("2,857,700"), 2857700);
  assert.equal(parseNum("3,638.64"), 3638.64);
  assert.equal(parseNum("-"), 0);
  assert.equal(parseNum(null), 0);
  assert.equal(parseNum(undefined), 0);
});

test("clampDays clamps out-of-range and invalid inputs", () => {
  assert.equal(clampDays(undefined), 365);
  assert.equal(clampDays("abc"), 365);
  assert.equal(clampDays(0), 1);
  assert.equal(clampDays(-5), 1);
  assert.equal(clampDays(99999), 3650);
  assert.equal(clampDays("30"), 30);
});

test("parseTgjuLive divides IRR items by 10, keeps USD items, and applies dt sign", () => {
  const result = parseTgjuLive({
    current: {
      price_dollar_rl: { p: "2,857,700", d: "4,300", dp: 0.15, dt: "low", ts: "2026-12-27 19:59:57" },
      ons: { p: "3,638.64", d: "10.50", dp: 0.29, dt: "high", ts: "2026-12-25 00:00:00" },
      "crypto-bitcoin": { p: "50,272.65", d: "857.74", dp: 1.74, dt: "", ts: "2026-12-27 21:52:46" },
    },
  });

  const bySym = new Map(result.map((x) => [x.symbol, x]));
  assert.equal(bySym.get("USD")?.price, 285770);
  assert.equal(bySym.get("USD")?.change_value, -430);
  assert.equal(bySym.get("USD")?.change_percent, -0.15);
  assert.equal(bySym.get("USD")?.date, "2026-12-27");
  assert.equal(bySym.get("USD")?.time, "19:59");
  assert.ok((bySym.get("USD")?.time_unix ?? 0) > 0);

  assert.equal(bySym.get("XAUUSD")?.price, 3638.64);
  assert.equal(bySym.get("XAUUSD")?.change_value, 10.5);

  assert.equal(bySym.get("BTC")?.price, 50272.65);
  assert.equal(bySym.get("BTC")?.change_value, 0);
});

test("parseTgjuHistory reverses newest-first rows and scales IRR to Toman", () => {
  const now = Date.parse("2026-12-27T00:00:00Z");
  const pts = parseTgjuHistory(
    {
      data: [
        ["2,887,800", "2,861,000", "2,891,000", "2,862,000", "", "", "2026/12/26", "1405/10/05"],
        ["2,899,400", "2,887,000", "2,905,000", "2,897,100", "", "", "2026/12/24", "1405/10/03"],
        ["0", "0", "0", "0", "", "", "2026/12/23", "1405/10/02"],
      ],
    },
    SYMBOLS.USD,
    30,
    now
  );

  assert.equal(pts.length, 2);
  assert.equal(pts[0].time, "2026-12-24");
  assert.equal(pts[1].time, "2026-12-26");
  assert.equal(pts[1].open, 288780);
  assert.equal(pts[1].low, 286100);
  assert.equal(pts[1].high, 289100);
  assert.equal(pts[1].price, 286200);
});

test("parseIranMarketLive and parseIranMarketHistory map categories and trim correctly", () => {
  const live = parseIranMarketLive({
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
        ],
      },
    },
  });
  assert.equal(live.length, 1);
  assert.equal(live[0].symbol, "USD");
  assert.equal(live[0].price, 285770);
  assert.equal(live[0].change_value, -430);

  const now = Date.parse("2026-12-27T00:00:00Z");
  const hist = parseIranMarketHistory(
    {
      data: [
        { t_tehran: "2026-11-01T00:00:00+03:30", open: 100, low: 90, high: 110, close: 105, volume: null },
        { t_tehran: "2026-12-20T00:00:00+03:30", open: 200, low: 190, high: 210, close: 205, volume: null },
        { t_tehran: "2026-12-26T00:00:00+03:30", open: 210, low: 200, high: 220, close: 215, volume: null },
      ],
    },
    10,
    now
  );
  assert.equal(hist.length, 2);
  assert.equal(hist[0].time, "2026-12-20");
  assert.equal(hist[1].price, 215);
});

test("trimToDays keeps at least two points for short ranges on daily data", () => {
  const now = Date.parse("2026-12-27T00:00:00Z");
  const pts = [
    { time: "2026-12-20", price: 1, open: 1, high: 1, low: 1, volume: 0 },
    { time: "2026-12-24", price: 2, open: 2, high: 2, low: 2, volume: 0 },
    { time: "2026-12-26", price: 3, open: 3, high: 3, low: 3, volume: 0 },
  ];
  const out = trimToDays(pts, 1, now);
  assert.deepEqual(out.map((p) => p.time), ["2026-12-24", "2026-12-26"]);
});

test("parseTgjuLive and parseIranMarketLive reject malformed payloads", () => {
  assert.throws(() => parseTgjuLive({}));
  assert.throws(() => parseIranMarketLive({}));
});
