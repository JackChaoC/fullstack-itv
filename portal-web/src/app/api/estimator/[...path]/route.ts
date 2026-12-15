import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/proxy";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const baseUrl = process.env.ESTIMATOR_API_URL || "http://localhost:8001";
  const upstreamPath = path[0] === "health" ? path : ["api", "estimator", ...path];
  return proxyRequest(req, baseUrl, upstreamPath, "Property Value Estimator API");
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
