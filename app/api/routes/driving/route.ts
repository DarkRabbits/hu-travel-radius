import { NextResponse } from "next/server";
import { CITY_BY_ID } from "@/data/cities";
import { wgs84ToGcj02 } from "@/lib/geo";
import { isShanghaiCoordinate } from "@/lib/origin";

const MAX_DESTINATIONS = 12;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface DrivingRequest {
  origin?: {
    lng?: number;
    lat?: number;
  };
  destinationIds?: string[];
}

interface CachedDuration {
  outboundMinutes: number;
  inboundMinutes: number;
  calculatedAt: string;
  expiresAt: number;
}

const routeCache = new Map<string, CachedDuration>();

function cacheKey(origin: { lng: number; lat: number }, cityId: string): string {
  return `${origin.lng.toFixed(4)},${origin.lat.toFixed(4)}:${cityId}`;
}

function parseDuration(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const route = (payload as { route?: unknown }).route;
  if (!route || typeof route !== "object") return null;
  const paths = (route as { paths?: unknown }).paths;
  if (!Array.isArray(paths) || paths.length === 0) return null;
  const firstPath = paths[0];
  if (!firstPath || typeof firstPath !== "object") return null;

  const cost = (firstPath as { cost?: unknown }).cost;
  const rawDuration =
    cost && typeof cost === "object"
      ? (cost as { duration?: unknown }).duration
      : (firstPath as { duration?: unknown }).duration;
  const seconds = typeof rawDuration === "string" ? Number(rawDuration) : rawDuration;
  return typeof seconds === "number" && Number.isFinite(seconds) ? Math.max(1, Math.round(seconds / 60)) : null;
}

async function requestDuration(
  key: string,
  origin: [number, number],
  destination: [number, number],
): Promise<number> {
  const params = new URLSearchParams({
    key,
    origin: `${origin[0].toFixed(6)},${origin[1].toFixed(6)}`,
    destination: `${destination[0].toFixed(6)},${destination[1].toFixed(6)}`,
    strategy: "32",
    show_fields: "cost",
  });
  const response = await fetch(`https://restapi.amap.com/v5/direction/driving?${params}`, {
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`AMAP_HTTP_${response.status}`);

  const payload: unknown = await response.json();
  const duration = parseDuration(payload);
  if (duration === null) throw new Error("AMAP_DURATION_MISSING");
  return duration;
}

async function calculateCityRoute(
  apiKey: string,
  origin: { lng: number; lat: number },
  cityId: string,
) {
  const city = CITY_BY_ID.get(cityId);
  if (!city) throw new Error("UNKNOWN_CITY");

  const cacheId = cacheKey(origin, cityId);
  const cached = routeCache.get(cacheId);
  if (cached && cached.expiresAt > Date.now()) {
    return { cityId, ...cached, cached: true };
  }

  const originGcj = wgs84ToGcj02(origin.lng, origin.lat);
  const destinationGcj = wgs84ToGcj02(city.lng, city.lat);
  const [outboundMinutes, inboundMinutes] = await Promise.all([
    requestDuration(apiKey, originGcj, destinationGcj),
    requestDuration(apiKey, destinationGcj, originGcj),
  ]);
  const calculatedAt = new Date().toISOString();
  const value: CachedDuration = {
    outboundMinutes,
    inboundMinutes,
    calculatedAt,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  routeCache.set(cacheId, value);
  return { cityId, ...value, cached: false };
}

export async function POST(request: Request) {
  const apiKey = process.env.AMAP_WEB_SERVICE_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { code: "AMAP_NOT_CONFIGURED", message: "未配置高德 Web 服务 Key，继续使用参考驾车时长。" },
      { status: 503 },
    );
  }

  let body: DrivingRequest;
  try {
    body = (await request.json()) as DrivingRequest;
  } catch {
    return NextResponse.json({ code: "INVALID_JSON", message: "请求格式不正确。" }, { status: 400 });
  }

  const lng = body.origin?.lng;
  const lat = body.origin?.lat;
  const destinationIds = body.destinationIds;
  if (
    typeof lng !== "number" ||
    typeof lat !== "number" ||
    !isShanghaiCoordinate(lng, lat) ||
    !Array.isArray(destinationIds) ||
    destinationIds.length === 0
  ) {
    return NextResponse.json({ code: "INVALID_QUERY", message: "起点或目的城市不符合要求。" }, { status: 400 });
  }

  const uniqueIds = [...new Set(destinationIds)].slice(0, MAX_DESTINATIONS);
  const results: Awaited<ReturnType<typeof calculateCityRoute>>[] = [];
  const errors: Array<{ cityId: string; code: string }> = [];

  for (let index = 0; index < uniqueIds.length; index += 3) {
    const batch = uniqueIds.slice(index, index + 3);
    const settled = await Promise.allSettled(
      batch.map((cityId) => calculateCityRoute(apiKey, { lng, lat }, cityId)),
    );
    settled.forEach((item, batchIndex) => {
      const cityId = batch[batchIndex];
      if (item.status === "fulfilled") {
        results.push(item.value);
      } else {
        errors.push({ cityId, code: item.reason instanceof Error ? item.reason.message : "ROUTE_FAILED" });
      }
    });
  }

  return NextResponse.json({ results, errors });
}
