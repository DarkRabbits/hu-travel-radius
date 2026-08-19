import { NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function proxy(request: Request, context: RouteContext) {
  const { path } = await context.params;
  const requestUrl = new URL(request.url);
  const relativePath = path.join("/");
  const host = relativePath.startsWith("v4/map/styles") ? "https://webapi.amap.com" : "https://restapi.amap.com";
  const target = new URL(`${host}/${relativePath}`);
  requestUrl.searchParams.forEach((value, key) => target.searchParams.append(key, value));

  const securityCode = process.env.AMAP_SECURITY_JS_CODE;
  if (securityCode) target.searchParams.set("jscode", securityCode);

  const response = await fetch(target, {
    method: request.method,
    headers: {
      accept: request.headers.get("accept") ?? "*/*",
      "content-type": request.headers.get("content-type") ?? "application/json",
    },
    body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
    cache: "no-store",
  });

  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/octet-stream",
      "cache-control": response.headers.get("cache-control") ?? "private, max-age=0",
    },
  });
}

export const GET = proxy;
export const POST = proxy;
