import { NextRequest, NextResponse } from "next/server";
import { ALLOWED_DAYS, parseAllowedDays, SYMBOLS } from "@/lib/currencies";
import { fetchCachedCurrencyHistory } from "@/lib/history-cache";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const RATE_LIMIT = 45;
const RATE_WINDOW_MS = 60_000;

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/currencies/[symbol]/history">
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`history:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const { symbol } = await ctx.params;
  if (!Object.hasOwn(SYMBOLS, symbol)) {
    return NextResponse.json({ error: "Unknown symbol" }, { status: 400 });
  }

  const days = parseAllowedDays(request.nextUrl.searchParams.get("days"));
  if (days === null) {
    return NextResponse.json(
      { error: `Invalid days parameter. Allowed values: ${ALLOWED_DAYS.join(", ")}` },
      { status: 400 }
    );
  }

  try {
    const { data, source } = await fetchCachedCurrencyHistory(symbol, days);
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
