import { NextResponse } from "next/server";
import { gcj02ToWgs84 } from "@/lib/geo";
import { isShanghaiCoordinate } from "@/lib/origin";

interface GeocodeRequest {
  query?: string;
}

interface AmapGeocode {
  formatted_address?: unknown;
  province?: unknown;
  city?: unknown;
  district?: unknown;
  location?: unknown;
  level?: unknown;
}

interface AmapGeocodeResponse {
  status?: unknown;
  info?: unknown;
  geocodes?: unknown;
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function POST(request: Request) {
  const apiKey = process.env.AMAP_WEB_SERVICE_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        code: "AMAP_NOT_CONFIGURED",
        message: "地址搜索需要配置高德 Web 服务 Key；也可以直接粘贴上海市内经纬度。",
      },
      { status: 503 },
    );
  }

  let body: GeocodeRequest;
  try {
    body = (await request.json()) as GeocodeRequest;
  } catch {
    return NextResponse.json({ code: "INVALID_JSON", message: "请求格式不正确。" }, { status: 400 });
  }

  const query = body.query?.trim();
  if (!query || query.length < 2 || query.length > 120) {
    return NextResponse.json({ code: "INVALID_QUERY", message: "请输入2–120个字的上海地址或地标。" }, { status: 400 });
  }

  const params = new URLSearchParams({
    key: apiKey,
    address: query,
    city: "上海",
    output: "JSON",
  });

  try {
    const response = await fetch(`https://restapi.amap.com/v3/geocode/geo?${params}`, {
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`AMAP_HTTP_${response.status}`);

    const payload = (await response.json()) as AmapGeocodeResponse;
    if (payload.status !== "1" || !Array.isArray(payload.geocodes)) {
      return NextResponse.json(
        { code: "GEOCODE_FAILED", message: `地址服务暂时不可用：${textValue(payload.info) || "未知错误"}` },
        { status: 502 },
      );
    }

    const results = payload.geocodes
      .slice(0, 5)
      .map((item: AmapGeocode) => {
        const [gcjLng, gcjLat] = textValue(item.location).split(",").map(Number);
        if (!Number.isFinite(gcjLng) || !Number.isFinite(gcjLat)) return null;
        const [lng, lat] = gcj02ToWgs84(gcjLng, gcjLat);
        if (!isShanghaiCoordinate(lng, lat)) return null;

        const district = textValue(item.district);
        const formattedAddress = textValue(item.formatted_address) || query;
        return {
          name: query,
          area: district || textValue(item.city) || textValue(item.province) || "上海市",
          address: formattedAddress,
          lng: Number(lng.toFixed(6)),
          lat: Number(lat.toFixed(6)),
          level: textValue(item.level),
        };
      })
      .filter((item) => item !== null);

    if (results.length === 0) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "没有在上海市内找到这个地址，请补充区、道路或门牌信息。" },
        { status: 404 },
      );
    }

    return NextResponse.json({ results });
  } catch (error) {
    const code = error instanceof Error ? error.message : "GEOCODE_REQUEST_FAILED";
    return NextResponse.json({ code, message: "地址服务连接失败，请稍后再试。" }, { status: 502 });
  }
}
