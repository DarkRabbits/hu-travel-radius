import { CITIES, CITY_DATA_UPDATED_AT, type City } from "@/data/cities";
import type { ShanghaiOrigin } from "@/data/origins";

export type TransportMode = "driving" | "rail";
export type SortMode = "travel" | "stay";
export type SegmentKind =
  | "local_transfer"
  | "station_buffer"
  | "driving"
  | "train"
  | "safety_buffer";
export type DataSource = "amap" | "driving_reference" | "rail_reference" | "product_rule";

export interface TimeSegment {
  kind: SegmentKind;
  label: string;
  minutes: number;
  source: DataSource;
}

export interface LiveDrivingDuration {
  outboundMinutes: number;
  inboundMinutes: number;
  calculatedAt: string;
}

export interface ReachabilityQuery {
  origin: ShanghaiOrigin;
  mode: TransportMode;
  totalMinutes: number;
  minimumStayMinutes: number;
  departureAt?: string;
  liveDriving?: ReadonlyMap<string, LiveDrivingDuration>;
}

export interface ReachableCity {
  city: City;
  mode: TransportMode;
  outbound: TimeSegment[];
  inbound: TimeSegment[];
  roundTripMinutes: number;
  stayMinutes: number;
  reachable: boolean;
  source: "amap" | "reference";
  dataUpdatedAt: string;
  assumptions: string[];
  warnings: string[];
}

const STATION_BUFFER_MINUTES = 40;

function sumSegments(segments: TimeSegment[]): number {
  return segments.reduce((sum, segment) => sum + segment.minutes, 0);
}

function makeDrivingResult(city: City, query: ReachabilityQuery): ReachableCity {
  const live = query.liveDriving?.get(city.id);
  const outboundDrive = live
    ? Math.max(1, Math.round(live.outboundMinutes))
    : Math.max(30, city.driveMinutes + query.origin.driveOffsetMinutes);
  const inboundDrive = live
    ? Math.max(1, Math.round(live.inboundMinutes))
    : Math.max(30, Math.round(outboundDrive * 1.04));
  const outboundBuffer = Math.max(15, Math.round(outboundDrive * 0.1));
  const inboundBuffer = Math.max(15, Math.round(inboundDrive * 0.1));
  const routeSource: DataSource = live ? "amap" : "driving_reference";

  const outbound: TimeSegment[] = [
    { kind: "driving", label: `${query.origin.name} → ${city.name}`, minutes: outboundDrive, source: routeSource },
    { kind: "safety_buffer", label: "停车与路况缓冲", minutes: outboundBuffer, source: "product_rule" },
  ];
  const inbound: TimeSegment[] = [
    { kind: "driving", label: `${city.name} → ${query.origin.name}`, minutes: inboundDrive, source: routeSource },
    { kind: "safety_buffer", label: "停车与路况缓冲", minutes: inboundBuffer, source: "product_rule" },
  ];
  const roundTripMinutes = sumSegments(outbound) + sumSegments(inbound);
  const stayMinutes = Math.max(0, query.totalMinutes - roundTripMinutes);

  return {
    city,
    mode: "driving",
    outbound,
    inbound,
    roundTripMinutes,
    stayMinutes,
    reachable: stayMinutes >= query.minimumStayMinutes,
    source: live ? "amap" : "reference",
    dataUpdatedAt: live?.calculatedAt ?? CITY_DATA_UPDATED_AT,
    assumptions: live
      ? ["道路耗时来自高德路线接口。", "每程另加停车与路况缓冲：不少于15分钟或道路耗时的10%。"]
      : [
          "当前未配置高德 Web 服务 Key，使用城市级参考驾车时长。",
          "每程另加停车与路况缓冲：不少于15分钟或道路耗时的10%。",
        ],
    warnings: live ? ["未来拥堵可能改变实际耗时，出发前请重新导航。"] : ["参考时长不反映实时路况，出发前请重新导航。"],
  };
}

function makeRailResult(city: City, query: ReachabilityQuery): ReachableCity | null {
  if (!city.rail) return null;

  const stationTransfer = query.origin.stationMinutes[city.rail.shanghaiStation];
  const returnTrainMinutes = Math.round(city.rail.trainMinutes * 1.03);
  const outbound: TimeSegment[] = [
    {
      kind: "local_transfer",
      label: `${query.origin.name} → ${city.rail.shanghaiStation}`,
      minutes: stationTransfer,
      source: "rail_reference",
    },
    {
      kind: "station_buffer",
      label: "提前到站",
      minutes: STATION_BUFFER_MINUTES,
      source: "product_rule",
    },
    {
      kind: "train",
      label: `${city.rail.shanghaiStation} → ${city.rail.destinationStation}`,
      minutes: city.rail.trainMinutes,
      source: "rail_reference",
    },
    {
      kind: "local_transfer",
      label: `${city.rail.destinationStation} → ${city.name}到达点`,
      minutes: city.rail.destinationTransferMinutes,
      source: "rail_reference",
    },
  ];
  const inbound: TimeSegment[] = [
    {
      kind: "local_transfer",
      label: `${city.name}到达点 → ${city.rail.destinationStation}`,
      minutes: city.rail.destinationTransferMinutes,
      source: "rail_reference",
    },
    {
      kind: "station_buffer",
      label: "提前到站",
      minutes: STATION_BUFFER_MINUTES,
      source: "product_rule",
    },
    {
      kind: "train",
      label: `${city.rail.destinationStation} → ${city.rail.shanghaiStation}`,
      minutes: returnTrainMinutes,
      source: "rail_reference",
    },
    {
      kind: "local_transfer",
      label: `${city.rail.shanghaiStation} → ${query.origin.name}`,
      minutes: stationTransfer,
      source: "rail_reference",
    },
  ];
  const roundTripMinutes = sumSegments(outbound) + sumSegments(inbound);
  const stayMinutes = Math.max(0, query.totalMinutes - roundTripMinutes);

  return {
    city,
    mode: "rail",
    outbound,
    inbound,
    roundTripMinutes,
    stayMinutes,
    reachable: stayMinutes >= query.minimumStayMinutes,
    source: "reference",
    dataUpdatedAt: CITY_DATA_UPDATED_AT,
    assumptions: [
      "列车运行与市内接驳采用参考时长，不代表当日实时班次。",
      `每程按提前到站${STATION_BUFFER_MINUTES}分钟计算。`,
      query.departureAt ? "出发日期用于行程语境和12306核验，不参与实时余票判断。" : "未设置具体班次时间。",
    ],
    warnings: ["未校验当日班次、票价与余票，请在12306完成最终核验。"],
  };
}

export function calculateCity(city: City, query: ReachabilityQuery): ReachableCity | null {
  const normalizedQuery: ReachabilityQuery = {
    ...query,
    totalMinutes: Math.max(0, Math.round(query.totalMinutes)),
    minimumStayMinutes: Math.max(0, Math.round(query.minimumStayMinutes)),
  };

  return normalizedQuery.mode === "driving"
    ? makeDrivingResult(city, normalizedQuery)
    : makeRailResult(city, normalizedQuery);
}

export function calculateReachableCities(
  query: ReachabilityQuery,
  sortMode: SortMode = "travel",
): ReachableCity[] {
  const results = CITIES.map((city) => calculateCity(city, query)).filter(
    (result): result is ReachableCity => result !== null && result.reachable,
  );

  return results.sort((first, second) => {
    if (sortMode === "stay") {
      return second.stayMinutes - first.stayMinutes || first.roundTripMinutes - second.roundTripMinutes;
    }
    return first.roundTripMinutes - second.roundTripMinutes || second.stayMinutes - first.stayMinutes;
  });
}

export function sumTimeSegments(segments: TimeSegment[]): number {
  return sumSegments(segments);
}
