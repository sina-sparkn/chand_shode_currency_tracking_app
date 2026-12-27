import { NextResponse } from "next/server";
import { fetchLiveCurrencies } from "@/lib/currencies";

export async function GET() {
  try {
    const { data, source } = await fetchLiveCurrencies();
    return NextResponse.json(data, {
      headers: {
        "X-Data-Source": source,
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
