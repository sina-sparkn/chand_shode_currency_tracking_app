import { NextRequest, NextResponse } from "next/server";
import { fetchCurrencyHistory, SYMBOLS } from "@/lib/currencies";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/currencies/[symbol]/history">
) {
  const { symbol } = await ctx.params;
  if (!Object.hasOwn(SYMBOLS, symbol)) {
    return NextResponse.json({ error: "Unknown symbol" }, { status: 400 });
  }

  const days = request.nextUrl.searchParams.get("days");
  try {
    const { data, source } = await fetchCurrencyHistory(symbol, days);
    return NextResponse.json(data, {
      headers: {
        "X-Data-Source": source,
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error(`Failed to fetch history for ${symbol}:`, error);
    return NextResponse.json(
      { error: "Failed to fetch historical data from all sources" },
      { status: 502 }
    );
  }
}
