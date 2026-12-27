export type Category = "currency" | "gold" | "cryptocurrency";

export interface CurrencyData {
  symbol: string;
  name_en: string;
  name: string;
  price: number;
  change_value: number;
  change_percent: number;
  unit: "تومان" | "دلار";
  date: string;
  time: string;
  time_unix: number;
  category: Category;
  icon: string;
  color: string;
}

export interface ChartPoint {
  time: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

export type DataSource = "tgju" | "iran-market" | "tgju+iran-market";

// Compact wire representation for RSC props so static metadata in SYMBOLS isn't duplicated in HTML.
export type CompactQuote = [
  symbol: string,
  price: number,
  change_value: number,
  change_percent: number,
  date: string,
  time: string,
  time_unix: number,
];

export function serializeQuotes(items: CurrencyData[]): CompactQuote[] {
  return items.map((c) => [
    c.symbol,
    c.price,
    c.change_value,
    c.change_percent,
    c.date,
    c.time,
    c.time_unix,
  ]);
}

export function hydrateQuotes(quotes: CompactQuote[]): CurrencyData[] {
  return quotes.flatMap(([symbol, price, change_value, change_percent, date, time, time_unix]) => {
    const meta = Object.hasOwn(SYMBOLS, symbol) ? SYMBOLS[symbol] : undefined;
    if (!meta) return [];
    return [
      {
        symbol,
        name_en: meta.name_en,
        name: meta.name,
        price,
        change_value,
        change_percent,
        unit: meta.unit,
        date,
        time,
        time_unix,
        category: meta.category,
        icon: meta.icon,
        color: meta.color,
      },
    ];
  });
}

export function quoteSignature(items: CurrencyData[]): string {
  return items.map((c) => `${c.symbol}:${c.price}:${c.time_unix}`).join("|");
}

export const ALLOWED_DAYS = [1, 7, 30, 365, 1825, 3650] as const;
export type AllowedDays = (typeof ALLOWED_DAYS)[number];
const ALLOWED_DAYS_SET = new Set<number>(ALLOWED_DAYS);

export const CORE_SYMBOLS = [
  "USD",
  "EUR",
  "GBP",
  "IR_GOLD_18K",
  "IR_COIN_EMAMI",
  "BTC",
] as const;

export const STALE_THRESHOLD_SECONDS = 2 * 3600;
const MIN_VALID_UNIX = Math.floor(Date.parse("2020-01-01T00:00:00Z") / 1000);
const MAX_FUTURE_SKEW_SECONDS = 600;
const MAX_HISTORY_DAYS = 3650;
const MAX_ABS_CHANGE_PCT = 90;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

interface SymbolMeta {
  tgju: string;
  iranMarket: string | null; // shortcut: UNI, FIL, ATOM are missing from iran-market fallback
  category: Category;
  name_en: string;
  name: string;
  unit: "تومان" | "دلار";
  icon: string;
  color: string;
}

const TGJU_LIVE_URL = "https://call1.tgju.org/ajax.json";
const TGJU_HISTORY_URL = "https://api.tgju.org/v1/market/indicator/summary-table-data";
const IRAN_MARKET_BASE = "https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data";
const FETCH_TIMEOUT_MS = 4500;

export const SYMBOLS: Record<string, SymbolMeta> = {
  // Currency symbols
  USD: {
    tgju: "price_dollar_rl",
    iranMarket: "USD_IRR_FREE",
    category: "currency",
    name_en: "US Dollar",
    name: "دلار",
    unit: "تومان",
    icon: "/icons/usd.svg",
    color: "#3b82f6",
  },
  EUR: {
    tgju: "price_eur",
    iranMarket: "EUR_IRR_FREE",
    category: "currency",
    name_en: "Euro",
    name: "یورو",
    unit: "تومان",
    icon: "/icons/eur.svg",
    color: "#8b5cf6",
  },
  GBP: {
    tgju: "price_gbp",
    iranMarket: "GBP_IRR_FREE",
    category: "currency",
    name_en: "British Pound",
    name: "پوند",
    unit: "تومان",
    icon: "/icons/gbp.svg",
    color: "#ef4444",
  },
  JPY: {
    tgju: "price_jpy",
    iranMarket: "JPY_IRR_FREE",
    category: "currency",
    name_en: "Japanese Yen",
    name: "ین ژاپن (۱۰۰ ین)",
    unit: "تومان",
    icon: "/icons/jpy.svg",
    color: "#f59e0b",
  },
  AED: {
    tgju: "price_aed",
    iranMarket: "AED_IRR_FREE",
    category: "currency",
    name_en: "UAE Dirham",
    name: "درهم امارات",
    unit: "تومان",
    icon: "/icons/aed.svg",
    color: "#10b981",
  },
  USDT_IRT: {
    tgju: "crypto-tether-irr",
    iranMarket: "USDT_IRR",
    category: "currency",
    name_en: "Tether Dollar",
    name: "دلار تتر",
    unit: "تومان",
    icon: "/icons/usdt.svg",
    color: "#22c55e",
  },
  CAD: {
    tgju: "price_cad",
    iranMarket: "CAD_IRR_FREE",
    category: "currency",
    name_en: "Canadian Dollar",
    name: "دلار کانادا",
    unit: "تومان",
    icon: "/icons/cad.svg",
    color: "#dc2626",
  },
  AUD: {
    tgju: "price_aud",
    iranMarket: "AUD_IRR_FREE",
    category: "currency",
    name_en: "Australian Dollar",
    name: "دلار استرالیا",
    unit: "تومان",
    icon: "/icons/aud.svg",
    color: "#2563eb",
  },
  CHF: {
    tgju: "price_chf",
    iranMarket: "CHF_IRR_FREE",
    category: "currency",
    name_en: "Swiss Franc",
    name: "فرانک سوئیس",
    unit: "تومان",
    icon: "/icons/chf.svg",
    color: "#ef4444",
  },
  CNY: {
    tgju: "price_cny",
    iranMarket: "CNY_IRR_FREE",
    category: "currency",
    name_en: "Chinese Yuan",
    name: "یوان چین",
    unit: "تومان",
    icon: "/icons/cny.svg",
    color: "#dc2626",
  },
  TRY: {
    tgju: "price_try",
    iranMarket: "TRY_IRR_FREE",
    category: "currency",
    name_en: "Turkish Lira",
    name: "لیر ترکیه",
    unit: "تومان",
    icon: "/icons/try.svg",
    color: "#e11d48",
  },
  SAR: {
    tgju: "price_sar",
    iranMarket: "SAR_IRR_FREE",
    category: "currency",
    name_en: "Saudi Riyal",
    name: "ریال عربستان",
    unit: "تومان",
    icon: "/icons/sar.svg",
    color: "#15803d",
  },
  QAR: {
    tgju: "price_qar",
    iranMarket: "QAR_IRR_FREE",
    category: "currency",
    name_en: "Qatari Riyal",
    name: "ریال قطر",
    unit: "تومان",
    icon: "/icons/qar.svg",
    color: "#881337",
  },
  KWD: {
    tgju: "price_kwd",
    iranMarket: "KWD_IRR_FREE",
    category: "currency",
    name_en: "Kuwaiti Dinar",
    name: "دینار کویت",
    unit: "تومان",
    icon: "/icons/kwd.svg",
    color: "#059669",
  },
  OMR: {
    tgju: "price_omr",
    iranMarket: "OMR_IRR_FREE",
    category: "currency",
    name_en: "Omani Rial",
    name: "ریال عمان",
    unit: "تومان",
    icon: "/icons/omr.png",
    color: "#b91c1c",
  },
  BHD: {
    tgju: "price_bhd",
    iranMarket: "BHD_IRR_FREE",
    category: "currency",
    name_en: "Bahraini Dinar",
    name: "دینار بحرین",
    unit: "تومان",
    icon: "/icons/bhd.svg",
    color: "#dc2626",
  },
  RUB: {
    tgju: "price_rub",
    iranMarket: "RUB_IRR_FREE",
    category: "currency",
    name_en: "Russian Ruble",
    name: "روبل روسیه",
    unit: "تومان",
    icon: "/icons/rub.svg",
    color: "#2563eb",
  },
  INR: {
    tgju: "price_inr",
    iranMarket: "INR_IRR_FREE",
    category: "currency",
    name_en: "Indian Rupee",
    name: "روپیه هند",
    unit: "تومان",
    icon: "/icons/inr.svg",
    color: "#ea580c",
  },
  AZN: {
    tgju: "price_azn",
    iranMarket: "AZN_IRR_FREE",
    category: "currency",
    name_en: "Azerbaijani Manat",
    name: "منات آذربایجان",
    unit: "تومان",
    icon: "/icons/azn.svg",
    color: "#0284c7",
  },
  THB: {
    tgju: "price_thb",
    iranMarket: "THB_IRR_FREE",
    category: "currency",
    name_en: "Thai Baht",
    name: "بات تایلند",
    unit: "تومان",
    icon: "/icons/thb.svg",
    color: "#1d4ed8",
  },

  // Gold symbols
  IR_GOLD_18K: {
    tgju: "geram18",
    iranMarket: "GOLD_18K_IRR",
    category: "gold",
    name_en: "18K Gold",
    name: "طلای ۱۸ عیار",
    unit: "تومان",
    icon: "/icons/gold.svg",
    color: "#eab308",
  },
  IR_GOLD_24K: {
    tgju: "geram24",
    iranMarket: "GOLD_24K_IRR",
    category: "gold",
    name_en: "24K Gold",
    name: "طلای ۲۴ عیار",
    unit: "تومان",
    icon: "/icons/gold.svg",
    color: "#f59e0b",
  },
  IR_GOLD_MELTED: {
    tgju: "mesghal",
    iranMarket: "GOLD_MESGHAL_IRR",
    category: "gold",
    name_en: "Melted Gold",
    name: "مثقال طلا",
    unit: "تومان",
    icon: "/icons/gold.svg",
    color: "#dc2626",
  },
  XAUUSD: {
    tgju: "ons",
    iranMarket: "XAU_USD",
    category: "gold",
    name_en: "Gold Ounce",
    name: "انس طلا",
    unit: "دلار",
    icon: "/icons/gold.svg",
    color: "#ca8a04",
  },
  IR_COIN_1G: {
    tgju: "gerami",
    iranMarket: "COIN_GRAMI_IRR",
    category: "gold",
    name_en: "1g Coin",
    name: "سکه گرمی",
    unit: "تومان",
    icon: "/icons/coin.svg",
    color: "#eab308",
  },
  IR_COIN_QUARTER: {
    tgju: "rob",
    iranMarket: "COIN_QUARTER_IRR",
    category: "gold",
    name_en: "Quarter Coin",
    name: "ربع سکه",
    unit: "تومان",
    icon: "/icons/coin.svg",
    color: "#f59e0b",
  },
  IR_COIN_HALF: {
    tgju: "nim",
    iranMarket: "COIN_HALF_IRR",
    category: "gold",
    name_en: "Half Coin",
    name: "نیم سکه",
    unit: "تومان",
    icon: "/icons/coin.svg",
    color: "#ca8a04",
  },
  IR_COIN_EMAMI: {
    tgju: "sekee",
    iranMarket: "COIN_EMAMI_IRR",
    category: "gold",
    name_en: "Emami Coin",
    name: "سکه امامی",
    unit: "تومان",
    icon: "/icons/coin.svg",
    color: "#dc2626",
  },
  IR_COIN_BAHAR: {
    tgju: "sekeb",
    iranMarket: "COIN_BAHAR_IRR",
    category: "gold",
    name_en: "Bahar Azadi Coin",
    name: "سکه بهار آزادی",
    unit: "تومان",
    icon: "/icons/coin.svg",
    color: "#ec4899",
  },

  // Cryptocurrency symbols
  BTC: {
    tgju: "crypto-bitcoin",
    iranMarket: "BTC_USD",
    category: "cryptocurrency",
    name_en: "Bitcoin",
    name: "بیت‌کوین",
    unit: "دلار",
    icon: "/icons/btc.svg",
    color: "#f7931a",
  },
  ETH: {
    tgju: "crypto-ethereum",
    iranMarket: "ETH_USD",
    category: "cryptocurrency",
    name_en: "Ethereum",
    name: "اتریوم",
    unit: "دلار",
    icon: "/icons/eth.svg",
    color: "#627eea",
  },
  USDT: {
    tgju: "crypto-tether",
    iranMarket: "USDT_USD",
    category: "cryptocurrency",
    name_en: "Tether",
    name: "تتر",
    unit: "دلار",
    icon: "/icons/usdt.svg",
    color: "#26a17b",
  },
  XRP: {
    tgju: "crypto-ripple",
    iranMarket: "XRP_USD",
    category: "cryptocurrency",
    name_en: "XRP",
    name: "ریپل",
    unit: "دلار",
    icon: "/icons/xrp.svg",
    color: "#000000",
  },
  BNB: {
    tgju: "crypto-binance-coin",
    iranMarket: "BNB_USD",
    category: "cryptocurrency",
    name_en: "BNB",
    name: "بایننس کوین",
    unit: "دلار",
    icon: "/icons/bnb.svg",
    color: "#ffffff",
  },
  SOL: {
    tgju: "crypto-solana",
    iranMarket: "SOL_USD",
    category: "cryptocurrency",
    name_en: "Solana",
    name: "سولانا",
    unit: "دلار",
    icon: "/icons/sol.svg",
    color: "#14f195",
  },
  USDC: {
    tgju: "crypto-usd-coin",
    iranMarket: "USDC_USD",
    category: "cryptocurrency",
    name_en: "USD Coin",
    name: "یواس‌دی کوین",
    unit: "دلار",
    icon: "/icons/usdc.svg",
    color: "#2775ca",
  },
  DOGE: {
    tgju: "crypto-dogecoin",
    iranMarket: "DOGE_USD",
    category: "cryptocurrency",
    name_en: "Dogecoin",
    name: "دوج‌کوین",
    unit: "دلار",
    icon: "/icons/doge.svg",
    color: "#c2a633",
  },
  ADA: {
    tgju: "crypto-cardano",
    iranMarket: "ADA_USD",
    category: "cryptocurrency",
    name_en: "Cardano",
    name: "کاردانو",
    unit: "دلار",
    icon: "/icons/ada.svg",
    color: "#0033ad",
  },
  TRX: {
    tgju: "crypto-tron",
    iranMarket: "TRX_USD",
    category: "cryptocurrency",
    name_en: "TRON",
    name: "ترون",
    unit: "دلار",
    icon: "/icons/trx.svg",
    color: "#eb0029",
  },
  LINK: {
    tgju: "crypto-chainlink",
    iranMarket: "LINK_USD",
    category: "cryptocurrency",
    name_en: "Chainlink",
    name: "چین‌لینک",
    unit: "دلار",
    icon: "/icons/link.svg",
    color: "#ffffff",
  },
  AVAX: {
    tgju: "crypto-avalanche",
    iranMarket: "AVAX_USD",
    category: "cryptocurrency",
    name_en: "Avalanche",
    name: "آوالانچ",
    unit: "دلار",
    icon: "/icons/avax.svg",
    color: "#e84142",
  },
  XLM: {
    tgju: "crypto-stellar",
    iranMarket: "XLM_USD",
    category: "cryptocurrency",
    name_en: "Stellar",
    name: "استلار",
    unit: "دلار",
    icon: "/icons/xlm.svg",
    color: "#ffffff",
  },
  SHIB: {
    tgju: "crypto-shiba-inu",
    iranMarket: "SHIB_USD",
    category: "cryptocurrency",
    name_en: "Shiba Inu",
    name: "شیبا اینو",
    unit: "دلار",
    icon: "/icons/shib.png",
    color: "#ffffff",
  },
  DOT: {
    tgju: "crypto-polkadot",
    iranMarket: "DOT_USD",
    category: "cryptocurrency",
    name_en: "Polkadot",
    name: "پولکادات",
    unit: "دلار",
    icon: "/icons/dot.svg",
    color: "#e6007a",
  },
  LTC: {
    tgju: "crypto-litecoin",
    iranMarket: "LTC_USD",
    category: "cryptocurrency",
    name_en: "Litecoin",
    name: "لایت‌کوین",
    unit: "دلار",
    icon: "/icons/ltc.svg",
    color: "#a6a9aa",
  },
  UNI: {
    tgju: "crypto-uniswap",
    iranMarket: null,
    category: "cryptocurrency",
    name_en: "Uniswap",
    name: "یونی‌سواپ",
    unit: "دلار",
    icon: "/icons/uni.svg",
    color: "#ffffff",
  },
  FIL: {
    tgju: "crypto-filecoin",
    iranMarket: null,
    category: "cryptocurrency",
    name_en: "Filecoin",
    name: "فایل‌کوین",
    unit: "دلار",
    icon: "/icons/fil.svg",
    color: "#0090ff",
  },
  ATOM: {
    tgju: "crypto-cosmos",
    iranMarket: null,
    category: "cryptocurrency",
    name_en: "Cosmos",
    name: "کازماس",
    unit: "دلار",
    icon: "/icons/atom.svg",
    color: "#2d3142",
  },
};

export function parseNum(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/,/g, "").trim();
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseAllowedDays(value: unknown): AllowedDays | null {
  if (value === null || value === undefined || value === "") return 365;
  const str = String(value).trim();
  if (!/^\d+$/.test(str)) return null;
  const n = Number(str);
  return ALLOWED_DAYS_SET.has(n) ? (n as AllowedDays) : null;
}

export function isValidUnixTimestamp(tsUnix: number, nowMs = Date.now()): boolean {
  if (!Number.isFinite(tsUnix) || tsUnix < MIN_VALID_UNIX) return false;
  return tsUnix <= Math.floor(nowMs / 1000) + MAX_FUTURE_SKEW_SECONDS;
}

function parseTimestamp(
  raw: string,
  assumeTehran: boolean,
  nowMs = Date.now()
): number | null {
  if (!raw) return null;
  const normalized = assumeTehran ? `${raw.replace(" ", "T")}+03:30` : raw;
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms)) return null;
  const unix = Math.floor(ms / 1000);
  return isValidUnixTimestamp(unix, nowMs) ? unix : null;
}

export function hasCoreSymbols(items: CurrencyData[]): boolean {
  const present = new Set(items.map((item) => item.symbol));
  return CORE_SYMBOLS.every((symbol) => present.has(symbol));
}

export function isSnapshotStale(
  items: CurrencyData[],
  source: DataSource,
  nowMs = Date.now()
): boolean {
  if (source !== "tgju") return true;
  if (items.length === 0) return true;
  const nowSec = Math.floor(nowMs / 1000);
  const timestamps = items
    .map((i) => i.time_unix)
    .filter((t) => Number.isFinite(t) && t > 0)
    .sort((a, b) => a - b);
  if (timestamps.length === 0) return true;
  const median = timestamps[Math.floor(timestamps.length / 2)];
  return nowSec - median > STALE_THRESHOLD_SECONDS;
}

export function mergeLiveCurrencies(
  primary: CurrencyData[],
  fallback: CurrencyData[],
  nowMs = Date.now()
): { data: CurrencyData[]; source: DataSource } {
  const validPrimary = new Map<string, CurrencyData>();
  for (const item of primary) {
    if (item.price > 0 && isValidUnixTimestamp(item.time_unix, nowMs)) {
      validPrimary.set(item.symbol, item);
    }
  }
  const validFallback = new Map<string, CurrencyData>();
  for (const item of fallback) {
    if (item.price > 0 && isValidUnixTimestamp(item.time_unix, nowMs)) {
      validFallback.set(item.symbol, item);
    }
  }

  let usedPrimary = false;
  let usedFallback = false;
  const data: CurrencyData[] = [];

  for (const symbol of Object.keys(SYMBOLS)) {
    const p = validPrimary.get(symbol);
    if (p) {
      data.push(p);
      usedPrimary = true;
      continue;
    }
    const f = validFallback.get(symbol);
    if (f) {
      data.push(f);
      usedFallback = true;
    }
  }

  const source: DataSource =
    usedPrimary && usedFallback
      ? "tgju+iran-market"
      : usedFallback
      ? "iran-market"
      : "tgju";
  return { data, source };
}

function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function downsamplePoints(points: ChartPoint[], days: number): ChartPoint[] {
  if (points.length <= 2 || days <= 365) return points;
  const bucketKey =
    days <= 1825 ? (date: string) => getIsoWeekKey(date) : (date: string) => date.slice(0, 7);

  const buckets = new Map<string, ChartPoint>();
  for (const pt of points) {
    const key = bucketKey(pt.time);
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, { ...pt });
    } else {
      existing.high = Math.max(existing.high, pt.high || pt.price);
      existing.low = Math.min(existing.low || pt.price, pt.low || pt.price);
      existing.price = pt.price;
      existing.time = pt.time;
      existing.volume += pt.volume;
    }
  }
  return Array.from(buckets.values());
}

export function trimToDays(points: ChartPoint[], days: number, now = Date.now()): ChartPoint[] {
  const cutoff = new Date(now - days * 86_400_000).toISOString().slice(0, 10);
  const filtered = points.filter((p) => p.time >= cutoff);
  // Keep at least two points so short ranges (like 1D on daily candles) still render a line.
  return filtered.length >= 2 ? filtered : points.slice(-2);
}

function rejectHistoryOutliers(points: ChartPoint[]): ChartPoint[] {
  if (points.length < 3) return points;
  const out: ChartPoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = out[out.length - 1].price;
    const curr = points[i].price;
    const next = points[i + 1].price;
    const jumpFromPrev = Math.max(curr / prev, prev / curr);
    const prevNextClose = Math.max(next / prev, prev / next) < 2;
    if (jumpFromPrev > 5 && prevNextClose) {
      continue;
    }
    out.push(points[i]);
  }
  out.push(points[points.length - 1]);
  return out;
}

function dedupeAndCapHistory(points: ChartPoint[], now = Date.now()): ChartPoint[] {
  const cutoff = new Date(now - MAX_HISTORY_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const byDate = new Map<string, ChartPoint>();
  for (const pt of points) {
    if (pt.time >= cutoff) byDate.set(pt.time, pt);
  }
  const sorted = Array.from(byDate.values()).sort((a, b) =>
    a.time.localeCompare(b.time)
  );
  return rejectHistoryOutliers(sorted);
}

export function parseTgjuLive(payload: unknown, nowMs = Date.now()): CurrencyData[] {
  const current = (payload as { current?: Record<string, Record<string, unknown>> })?.current;
  if (!current || typeof current !== "object" || Array.isArray(current)) {
    throw new Error("Unexpected TGJU live payload");
  }

  return Object.entries(SYMBOLS).flatMap(([symbol, meta]) => {
    const entry = current[meta.tgju];
    if (!entry || typeof entry !== "object") return [];

    // TGJU quotes IRR items in Rial; divide by 10 to display Toman.
    const divisor = meta.unit === "تومان" ? 10 : 1;
    const rawPrice = parseNum(entry.p);
    if (rawPrice === null || rawPrice <= 0) return [];

    const ts = typeof entry.ts === "string" ? entry.ts.trim() : "";
    const timeUnix = parseTimestamp(ts, true, nowMs);
    if (timeUnix === null) return [];

    const sign = entry.dt === "low" ? -1 : entry.dt === "high" ? 1 : 0;
    const rawChange = parseNum(entry.d) ?? 0;
    const rawPct = parseNum(entry.dp) ?? 0;
    if (Math.abs(rawPct) > MAX_ABS_CHANGE_PCT) return [];

    return [
      {
        symbol,
        name_en: meta.name_en,
        name: meta.name,
        price: rawPrice / divisor,
        change_value: (rawChange / divisor) * sign,
        change_percent: rawPct * sign,
        unit: meta.unit,
        date: ts.slice(0, 10),
        time: ts.slice(11, 16),
        time_unix: timeUnix,
        category: meta.category,
        icon: meta.icon,
        color: meta.color,
      },
    ];
  });
}

export function parseIranMarketLive(payload: unknown, nowMs = Date.now()): CurrencyData[] {
  const categories = (payload as { data?: { categories?: Record<string, unknown> } })?.data?.categories;
  if (!categories || typeof categories !== "object" || Array.isArray(categories)) {
    throw new Error("Unexpected iran-market payload");
  }

  const bySymbol = new Map<string, Record<string, unknown>>();
  for (const list of Object.values(categories)) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item && typeof item === "object" && !Array.isArray(item) && typeof (item as Record<string, unknown>).symbol === "string") {
        const rec = item as Record<string, unknown>;
        bySymbol.set(rec.symbol as string, rec);
      }
    }
  }

  return Object.entries(SYMBOLS).flatMap(([symbol, meta]) => {
    const entry = meta.iranMarket ? bySymbol.get(meta.iranMarket) : undefined;
    if (!entry) return [];

    const price = parseNum(entry.price);
    if (price === null || price <= 0) return [];

    const changePct = parseNum(entry.change_pct) ?? 0;
    const changeVal = parseNum(entry.change) ?? 0;
    if (Math.abs(changePct) > MAX_ABS_CHANGE_PCT) return [];

    const ts = typeof entry.timestamp_tehran === "string" ? entry.timestamp_tehran.trim() : "";
    const timeUnix = parseTimestamp(ts, false, nowMs);
    if (timeUnix === null) return [];

    return [
      {
        symbol,
        name_en: meta.name_en,
        name: meta.name,
        price,
        change_value: changeVal,
        change_percent: changePct,
        unit: meta.unit,
        date: ts.slice(0, 10),
        time: ts.slice(11, 16),
        time_unix: timeUnix,
        category: meta.category,
        icon: meta.icon,
        color: meta.color,
      },
    ];
  });
}

export function parseFullTgjuHistory(
  payload: unknown,
  meta: Pick<SymbolMeta, "unit">,
  now = Date.now()
): ChartPoint[] {
  const rows = (payload as { data?: unknown })?.data;
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const divisor = meta.unit === "تومان" ? 10 : 1;
  // TGJU rows arrive newest-first: [open, low, high, close, change, changePct, gregDate, jalaliDate].
  const points: ChartPoint[] = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 7) continue;
    const date = typeof row[6] === "string" ? row[6].replaceAll("/", "-").trim() : "";
    if (!DATE_RE.test(date)) continue;
    const price = parseNum(row[3]);
    if (price === null || price <= 0) continue;
    const open = parseNum(row[0]);
    const low = parseNum(row[1]);
    const high = parseNum(row[2]);
    const p = price / divisor;
    const o = open !== null && open > 0 ? open / divisor : p;
    const l = low !== null && low > 0 ? low / divisor : p;
    const h = high !== null && high > 0 ? high / divisor : p;
    if (h < l) continue;
    points.push({ time: date, open: o, low: l, high: h, price: p, volume: 0 });
  }

  return dedupeAndCapHistory(points, now);
}

export function parseTgjuHistory(
  payload: unknown,
  meta: Pick<SymbolMeta, "unit">,
  days: number,
  now?: number
): ChartPoint[] {
  return downsamplePoints(
    trimToDays(parseFullTgjuHistory(payload, meta, now), days, now),
    days
  );
}

export function parseFullIranMarketHistory(payload: unknown, now = Date.now()): ChartPoint[] {
  const rows = (payload as { data?: unknown })?.data;
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const points: ChartPoint[] = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const row = raw as Record<string, unknown>;
    const date = typeof row.t_tehran === "string" ? row.t_tehran.slice(0, 10) : "";
    if (!DATE_RE.test(date)) continue;
    const close = parseNum(row.close);
    if (close === null || close <= 0) continue;
    const open = parseNum(row.open);
    const low = parseNum(row.low);
    const high = parseNum(row.high);
    const volume = parseNum(row.volume);
    const o = open !== null && open > 0 ? open : close;
    const l = low !== null && low > 0 ? low : close;
    const h = high !== null && high > 0 ? high : close;
    if (h < l) continue;
    points.push({
      time: date,
      open: o,
      low: l,
      high: h,
      price: close,
      volume: volume !== null && volume >= 0 ? volume : 0,
    });
  }

  return dedupeAndCapHistory(points, now);
}

export function parseIranMarketHistory(
  payload: unknown,
  days: number,
  now?: number
): ChartPoint[] {
  return downsamplePoints(
    trimToDays(parseFullIranMarketHistory(payload, now), days, now),
    days
  );
}

async function fetchJson(
  url: string,
  cacheOption: { revalidate: number } | { noStore: true }
): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Currency-Tracker-App/1.0" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    ...("noStore" in cacheOption
      ? { cache: "no-store" as const }
      : { next: { revalidate: cacheOption.revalidate } }),
  });
  if (!res.ok) throw new Error(`${url} failed: ${res.status}`);
  return res.json();
}

export async function fetchLiveCurrencies(): Promise<{
  data: CurrencyData[];
  source: DataSource;
  stale: boolean;
}> {
  let primary: CurrencyData[] = [];
  let primaryError: unknown = null;

  try {
    primary = parseTgjuLive(await fetchJson(TGJU_LIVE_URL, { revalidate: 30 }));
  } catch (err) {
    primaryError = err;
    console.error("TGJU live fetch failed:", err);
  }

  const allSymbolsPresent = primary.length === Object.keys(SYMBOLS).length;
  if (allSymbolsPresent && hasCoreSymbols(primary)) {
    return { data: primary, source: "tgju", stale: isSnapshotStale(primary, "tgju") };
  }

  let fallback: CurrencyData[] = [];
  try {
    fallback = parseIranMarketLive(
      await fetchJson(`${IRAN_MARKET_BASE}/latest-toman.json`, { revalidate: 300 })
    );
  } catch (err) {
    console.error("iran-market live fallback failed:", err);
    if (hasCoreSymbols(primary)) {
      return { data: primary, source: "tgju", stale: isSnapshotStale(primary, "tgju") };
    }
    throw primaryError ?? err;
  }

  const merged = mergeLiveCurrencies(primary, fallback);
  if (merged.data.length === 0 || !hasCoreSymbols(merged.data)) {
    throw new Error("Live currency feeds returned incomplete core symbols");
  }
  return {
    data: merged.data,
    source: merged.source,
    stale: isSnapshotStale(merged.data, merged.source),
  };
}

export async function fetchFullCurrencyHistoryUncached(
  symbol: string
): Promise<{ data: ChartPoint[]; source: DataSource }> {
  const meta = Object.hasOwn(SYMBOLS, symbol) ? SYMBOLS[symbol] : undefined;
  if (!meta) throw new Error("Unknown symbol");

  try {
    const url = `${TGJU_HISTORY_URL}/${meta.tgju}?length=${MAX_HISTORY_DAYS}`;
    // Bypass Next's 2MB raw fetch cache; caller caches trimmed compact result instead.
    const data = parseFullTgjuHistory(await fetchJson(url, { noStore: true }), meta);
    if (data.length === 0) throw new Error("TGJU returned no history");
    return { data, source: "tgju" };
  } catch (tgjuError) {
    console.error(`TGJU history fetch failed for ${symbol}, trying fallback:`, tgjuError);
    if (!meta.iranMarket) throw tgjuError;
    const data = parseFullIranMarketHistory(
      await fetchJson(`${IRAN_MARKET_BASE}/history/${meta.iranMarket}.json`, {
        noStore: true,
      })
    );
    if (data.length === 0) throw new Error("No historical data available");
    return { data, source: "iran-market" };
  }
}

export async function fetchCurrencyHistory(
  symbol: string,
  rawDays: unknown
): Promise<{ data: ChartPoint[]; source: DataSource }> {
  const days = parseAllowedDays(rawDays);
  if (days === null) throw new Error("Invalid days parameter");
  const full = await fetchFullCurrencyHistoryUncached(symbol);
  return {
    data: downsamplePoints(trimToDays(full.data, days), days),
    source: full.source,
  };
}
