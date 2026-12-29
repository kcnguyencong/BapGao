import { NextResponse } from "next/server";
import { getDbProviderInfo } from "@/lib/serverDb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const info = getDbProviderInfo();
  const buildId =
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    "local";
  return NextResponse.json(
    { ...info, buildId },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
