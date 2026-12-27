import {
  fetchLiveCurrencies,
  serializeQuotes,
  type CurrencyData,
  type ChartPoint,
  type DataSource,
} from "@/lib/currencies";
import { fetchCachedCurrencyHistory } from "@/lib/history-cache";
import { CurrencyDashboard } from "@/components/currency-dashboard";
import { SiteFooter } from "@/components/site-footer";

export const revalidate = 30;

export default async function HomePage() {
  const [liveRes, heroHistRes] = await Promise.allSettled([
    fetchLiveCurrencies(),
    fetchCachedCurrencyHistory("USD", 30),
  ]);

  let initialCurrencies: CurrencyData[] = [];
  let initialError = false;
  let initialSource: DataSource | null = null;
  if (liveRes.status === "fulfilled") {
    initialCurrencies = liveRes.value.data;
    initialSource = liveRes.value.source;
  } else {
    console.error("Initial currency fetch failed:", liveRes.reason);
    initialError = true;
  }

  const initialHeroHistory: Record<string, ChartPoint[]> =
    heroHistRes.status === "fulfilled" ? { USD: heroHistRes.value.data } : {};

  return (
    <CurrencyDashboard
      initialQuotes={serializeQuotes(initialCurrencies)}
      initialHeroHistory={initialHeroHistory}
      initialError={initialError}
      initialSource={initialSource}
      footer={<SiteFooter />}
    />
  );
}
