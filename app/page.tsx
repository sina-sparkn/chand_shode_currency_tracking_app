import {
  fetchLiveCurrencies,
  fetchCurrencyHistory,
  type CurrencyData,
  type ChartPoint,
} from "@/lib/currencies";
import { CurrencyDashboard } from "@/components/currency-dashboard";

export const revalidate = 30;

export default async function HomePage() {
  const [liveRes, heroHistRes] = await Promise.allSettled([
    fetchLiveCurrencies(),
    fetchCurrencyHistory("USD", 30),
  ]);

  let initialCurrencies: CurrencyData[] = [];
  let initialError = false;
  if (liveRes.status === "fulfilled") {
    initialCurrencies = liveRes.value.data;
  } else {
    console.error("Initial currency fetch failed:", liveRes.reason);
    initialError = true;
  }

  const initialHeroHistory: Record<string, ChartPoint[]> =
    heroHistRes.status === "fulfilled" ? { USD: heroHistRes.value.data } : {};

  return (
    <CurrencyDashboard
      initialCurrencies={initialCurrencies}
      initialHeroHistory={initialHeroHistory}
      initialError={initialError}
    />
  );
}
