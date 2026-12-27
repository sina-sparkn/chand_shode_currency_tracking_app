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

export type DataSource = "tgju" | "iran-market";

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
const FETCH_TIMEOUT_MS = 8000;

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

export function parseNum(value: unknown): number {
  const n = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function clampDays(value: unknown): number {
  const raw = Number(value ?? 365);
  return Number.isFinite(raw) ? Math.min(Math.max(Math.round(raw), 1), 3650) : 365;
}

export function trimToDays(points: ChartPoint[], days: number, now = Date.now()): ChartPoint[] {
  const cutoff = new Date(now - days * 86_400_000).toISOString().slice(0, 10);
  const filtered = points.filter((p) => p.time >= cutoff);
  // Keep at least two points so short ranges (like 1D on daily candles) still render a line.
  return filtered.length >= 2 ? filtered : points.slice(-2);
}

export function parseTgjuLive(payload: unknown): CurrencyData[] {
  const current = (payload as { current?: Record<string, Record<string, unknown>> })?.current;
  if (!current || typeof current !== "object") {
    throw new Error("Unexpected TGJU live payload");
  }

  return Object.entries(SYMBOLS).flatMap(([symbol, meta]) => {
    const entry = current[meta.tgju];
    if (!entry) return [];

    // TGJU quotes IRR items in Rial; divide by 10 to display Toman.
    const divisor = meta.unit === "تومان" ? 10 : 1;
    const sign = entry.dt === "low" ? -1 : entry.dt === "high" ? 1 : 0;
    const ts = typeof entry.ts === "string" ? entry.ts : "";
    const parsedTs = ts ? Date.parse(`${ts.replace(" ", "T")}+03:30`) : NaN;

    return [
      {
        symbol,
        name_en: meta.name_en,
        name: meta.name,
        price: parseNum(entry.p) / divisor,
        change_value: (parseNum(entry.d) / divisor) * sign,
        change_percent: parseNum(entry.dp) * sign,
        unit: meta.unit,
        date: ts.slice(0, 10),
        time: ts.slice(11, 16),
        time_unix: Number.isFinite(parsedTs) ? Math.floor(parsedTs / 1000) : 0,
        category: meta.category,
        icon: meta.icon,
        color: meta.color,
      },
    ];
  });
}

export function parseIranMarketLive(payload: unknown): CurrencyData[] {
  const categories = (payload as { data?: { categories?: Record<string, unknown> } })?.data?.categories;
  if (!categories || typeof categories !== "object") {
    throw new Error("Unexpected iran-market payload");
  }

  const bySymbol = new Map<string, Record<string, unknown>>();
  for (const list of Object.values(categories)) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item && typeof item.symbol === "string") bySymbol.set(item.symbol, item);
    }
  }

  return Object.entries(SYMBOLS).flatMap(([symbol, meta]) => {
    const entry = meta.iranMarket ? bySymbol.get(meta.iranMarket) : undefined;
    if (!entry) return [];

    const ts = typeof entry.timestamp_tehran === "string" ? entry.timestamp_tehran : "";
    const parsedTs = ts ? Date.parse(ts) : NaN;

    return [
      {
        symbol,
        name_en: meta.name_en,
        name: meta.name,
        price: parseNum(entry.price),
        change_value: parseNum(entry.change),
        change_percent: parseNum(entry.change_pct),
        unit: meta.unit,
        date: ts.slice(0, 10),
        time: ts.slice(11, 16),
        time_unix: Number.isFinite(parsedTs) ? Math.floor(parsedTs / 1000) : 0,
        category: meta.category,
        icon: meta.icon,
        color: meta.color,
      },
    ];
  });
}

export function parseTgjuHistory(payload: unknown, meta: Pick<SymbolMeta, "unit">, days: number, now?: number): ChartPoint[] {
  const rows = (payload as { data?: unknown })?.data;
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const divisor = meta.unit === "تومان" ? 10 : 1;
  // TGJU rows arrive newest-first: [open, low, high, close, change, changePct, gregDate, jalaliDate].
  const points = rows
    .map((row: unknown[]) => ({
      time: typeof row[6] === "string" ? row[6].replaceAll("/", "-") : "",
      open: parseNum(row[0]) / divisor,
      low: parseNum(row[1]) / divisor,
      high: parseNum(row[2]) / divisor,
      price: parseNum(row[3]) / divisor,
      volume: 0,
    }))
    .filter((p) => p.time && p.price > 0)
    .reverse();

  return trimToDays(points, days, now);
}

export function parseIranMarketHistory(payload: unknown, days: number, now?: number): ChartPoint[] {
  const rows = (payload as { data?: unknown })?.data;
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const points = rows
    .map((row: Record<string, unknown>) => ({
      time: typeof row.t_tehran === "string" ? row.t_tehran.slice(0, 10) : "",
      open: parseNum(row.open),
      low: parseNum(row.low),
      high: parseNum(row.high),
      price: parseNum(row.close),
      volume: parseNum(row.volume),
    }))
    .filter((p) => p.time && p.price > 0);

  return trimToDays(points, days, now);
}

async function fetchJson(url: string, revalidate: number): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Currency-Tracker-App/1.0" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`${url} failed: ${res.status}`);
  return res.json();
}

export async function fetchLiveCurrencies(): Promise<{ data: CurrencyData[]; source: DataSource }> {
  try {
    const data = parseTgjuLive(await fetchJson(TGJU_LIVE_URL, 30));
    if (data.length === 0) throw new Error("TGJU returned no matching symbols");
    return { data, source: "tgju" };
  } catch (tgjuError) {
    console.error("TGJU live fetch failed, trying iran-market fallback:", tgjuError);
    const data = parseIranMarketLive(await fetchJson(`${IRAN_MARKET_BASE}/latest-toman.json`, 300));
    if (data.length === 0) throw new Error("iran-market returned no matching symbols");
    return { data, source: "iran-market" };
  }
}

export async function fetchCurrencyHistory(
  symbol: string,
  rawDays: unknown
): Promise<{ data: ChartPoint[]; source: DataSource }> {
  const meta = Object.hasOwn(SYMBOLS, symbol) ? SYMBOLS[symbol] : undefined;
  if (!meta) throw new Error("Unknown symbol");

  const days = clampDays(rawDays);
  try {
    const url = `${TGJU_HISTORY_URL}/${meta.tgju}?length=${Math.max(days, 2)}`;
    const data = parseTgjuHistory(await fetchJson(url, 300), meta, days);
    if (data.length === 0) throw new Error("TGJU returned no history");
    return { data, source: "tgju" };
  } catch (tgjuError) {
    console.error("TGJU history fetch failed, trying iran-market fallback:", tgjuError);
    if (!meta.iranMarket) throw tgjuError;
    const data = parseIranMarketHistory(
      await fetchJson(`${IRAN_MARKET_BASE}/history/${meta.iranMarket}.json`, 300),
      days
    );
    if (data.length === 0) throw new Error("No historical data available");
    return { data, source: "iran-market" };
  }
}
