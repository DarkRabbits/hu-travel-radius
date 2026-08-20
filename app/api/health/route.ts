import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    providers: {
      amapDriving: Boolean(process.env.AMAP_WEB_SERVICE_KEY),
      amapGeocoding: Boolean(process.env.AMAP_WEB_SERVICE_KEY),
      amapMap: Boolean(process.env.NEXT_PUBLIC_AMAP_JS_KEY),
      rail: "reference",
      flight: "reference",
      worldMap: "built-in",
    },
  });
}
