import { NextRequest, NextResponse } from "next/server";

export async function proxyRequest(
  req: NextRequest,
  targetBaseUrl: string,
  pathSegments: string[],
  serviceName: string
): Promise<NextResponse> {
  const cleanBase = targetBaseUrl.replace(/\/+$/, "");
  const joinedPath = pathSegments.map((s) => encodeURIComponent(s)).join("/");
  const search = req.nextUrl.search || "";
  const targetUrl = `${cleanBase}/${joinedPath}${search}`;

  const headers = new Headers();
  const incomingContentType = req.headers.get("content-type");
  if (incomingContentType) {
    headers.set("content-type", incomingContentType);
  }
  const accept = req.headers.get("accept");
  if (accept) {
    headers.set("accept", accept);
  }

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    const upstreamRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    const resHeaders = new Headers();
    const upstreamType = upstreamRes.headers.get("content-type");
    if (upstreamType) {
      resHeaders.set("content-type", upstreamType);
    }
    const disposition = upstreamRes.headers.get("content-disposition");
    if (disposition) {
      resHeaders.set("content-disposition", disposition);
    }

    const resBuffer = await upstreamRes.arrayBuffer();
    return new NextResponse(resBuffer, {
      status: upstreamRes.status,
      headers: resHeaders,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Upstream service unreachable";
    return NextResponse.json(
      {
        error: `${serviceName} unavailable`,
        detail: message,
        target: targetUrl,
      },
      { status: 502 }
    );
  }
}
