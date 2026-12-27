import { NextRequest, NextResponse } from "next/server";
import { fetchLiveCurrencies } from "@/lib/currencies";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`live:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  try {
    const { data, source, stale } = await fetchLiveCurrencies();
    return NextResponse.json(data, {
      headers: {
        "X-Data-Source": source,
        "X-Data-Stale": stale ? "true" : "false",
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Failed to fetch live currency data:", error);
    return NextResponse.json(
      { error: "Failed to fetch live currency data from all sources" },
      { status: 502 }
    );
  }
}
