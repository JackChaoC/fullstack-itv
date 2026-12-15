import { NextResponse } from "next/server";
import { getPortalHealthServer } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await getPortalHealthServer();
  return NextResponse.json(health, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
