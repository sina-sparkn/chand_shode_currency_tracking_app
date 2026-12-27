import { unstable_cache } from "next/cache";
import {
  downsamplePoints,
  fetchFullCurrencyHistoryUncached,
  trimToDays,
  type AllowedDays,
  type ChartPoint,
  type DataSource,
} from "./currencies";

// Cache the parsed, capped full series once per symbol so raw >2MB upstream JSON
// never hits Next's fetch cache limit and range switches slice in memory.
const getCachedFullHistory = unstable_cache(
  async (symbol: string) => fetchFullCurrencyHistoryUncached(symbol),
  ["currency-full-history-v1"],
  { revalidate: 300 }
);

export async function fetchCachedCurrencyHistory(
  symbol: string,
  days: AllowedDays
): Promise<{ data: ChartPoint[]; source: DataSource }> {
  const full = await getCachedFullHistory(symbol);
  return {
    data: downsamplePoints(trimToDays(full.data, days), days),
    source: full.source,
  };
}
