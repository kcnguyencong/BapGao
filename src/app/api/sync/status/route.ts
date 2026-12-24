import { NextResponse } from "next/server";
import { getDbProviderInfo } from "@/lib/serverDb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const info = getDbProviderInfo();
  return NextResponse.json(info, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
