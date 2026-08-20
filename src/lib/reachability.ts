import { CITIES, CITY_DATA_UPDATED_AT, type City } from "@/data/cities";
import { FLIGHT_CITIES, FLIGHT_DATA_UPDATED_AT } from "@/data/flight-cities";
import type { ShanghaiOrigin } from "@/data/origins";
import { haversineKilometers } from "./geo";

export type TransportMode = "driving" | "rail" | "flight";
export type SortMode = "travel" | "stay";
export type SegmentKind =
  | "local_transfer"
  | "station_buffer"
  | "driving"
  | "train"
  | "safety_buffer"
  | "airport_transfer"
  | "airport_buffer"
  | "flight"
  | "connection_buffer";
export type DataSource =
  | "amap"
  | "driving_reference"
  | "rail_reference"
  | "flight_reference"
  | "product_rule";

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
const SHANGHAI_AIRPORTS = {
  PVG: { name: "上海浦东国际机场", lng: 121.8052, lat: 31.1443 },
  SHA: { name: "上海虹桥国际机场", lng: 121.3363, lat: 31.1979 },
} as const;

function sumSegments(segments: TimeSegment[]): number {
  return segments.reduce((sum, segment) => sum + segment.minutes, 0);
}

function makeDrivingResult(city: City, query: ReachabilityQuery): ReachableCity | null {
  if (city.driveMinutes === undefined) return null;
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

function roundToFive(minutes: number): number {
  return Math.max(5, Math.round(minutes / 5) * 5);
}

function estimateAirportTransferMinutes(origin: ShanghaiOrigin, airportCode: "PVG" | "SHA"): number {
  const airport = SHANGHAI_AIRPORTS[airportCode];
  const distance = haversineKilometers(origin, airport);
  return Math.max(30, Math.min(110, roundToFive(20 + distance * 1.4)));
}

function estimateFlightMinutes(origin: ShanghaiOrigin, city: City): number {
  const distance = haversineKilometers(origin, city);
  const cruiseSpeed = distance > 8_000 ? 850 : distance > 3_000 ? 820 : 760;
  return roundToFive(35 + (distance * 1.08 * 60) / cruiseSpeed);
}

function makeFlightResult(city: City, query: ReachabilityQuery): ReachableCity | null {
  if (!city.flight) return null;

  const reference = city.flight;
  const shanghaiAirport = SHANGHAI_AIRPORTS[reference.shanghaiAirport];
  const originTransferMinutes = estimateAirportTransferMinutes(query.origin, reference.shanghaiAirport);
  const outboundFlightMinutes = estimateFlightMinutes(query.origin, city);
  const inboundFlightMinutes = roundToFive(outboundFlightMinutes * 1.03);
  const connectionSegments: TimeSegment[] = reference.connectionMinutes > 0
    ? [{
        kind: "connection_buffer",
        label: "一次中转预留",
        minutes: reference.connectionMinutes,
        source: "product_rule",
      }]
    : [];

  const outbound: TimeSegment[] = [
    {
      kind: "airport_transfer",
      label: `${query.origin.name} → ${shanghaiAirport.name}`,
      minutes: originTransferMinutes,
      source: "flight_reference",
    },
    {
      kind: "airport_buffer",
      label: "值机、安检与候机",
      minutes: reference.airportBufferMinutes,
      source: "product_rule",
    },
    {
      kind: "flight",
      label: `${reference.shanghaiAirport} → ${reference.airportCode} 飞行段`,
      minutes: outboundFlightMinutes,
      source: "flight_reference",
    },
    ...connectionSegments,
    {
      kind: "airport_transfer",
      label: `${reference.airportName} → ${city.name}到达点`,
      minutes: reference.destinationTransferMinutes,
      source: "flight_reference",
    },
  ];
  const inbound: TimeSegment[] = [
    {
      kind: "airport_transfer",
      label: `${city.name}到达点 → ${reference.airportName}`,
      minutes: reference.destinationTransferMinutes,
      source: "flight_reference",
    },
    {
      kind: "airport_buffer",
      label: "值机、安检与候机",
      minutes: reference.airportBufferMinutes,
      source: "product_rule",
    },
    {
      kind: "flight",
      label: `${reference.airportCode} → ${reference.shanghaiAirport} 飞行段`,
      minutes: inboundFlightMinutes,
      source: "flight_reference",
    },
    ...connectionSegments,
    {
      kind: "airport_transfer",
      label: `${shanghaiAirport.name} → ${query.origin.name}`,
      minutes: originTransferMinutes,
      source: "flight_reference",
    },
  ];
  const roundTripMinutes = sumSegments(outbound) + sumSegments(inbound);
  const stayMinutes = Math.max(0, query.totalMinutes - roundTripMinutes);

  return {
    city,
    mode: "flight",
    outbound,
    inbound,
    roundTripMinutes,
    stayMinutes,
    reachable: stayMinutes >= query.minimumStayMinutes,
    source: "reference",
    dataUpdatedAt: FLIGHT_DATA_UPDATED_AT,
    assumptions: [
      "飞行段按两地球面距离与参考巡航速度估算，不代表具体航班时刻。",
      "市内接驳、值机安检候机、目的地接驳和完整返程均已计入。",
      `上海侧按${shanghaiAirport.name}估算，每程预留${reference.airportBufferMinutes}分钟值机候机。`,
      reference.connectionMinutes > 0
        ? `当前按一次中转并额外预留${reference.connectionMinutes}分钟计算。`
        : "当前按直飞参考模型计算。",
      query.departureAt ? "出发日期仅用于行程语境，不参与实时航班与票价判断。" : "未设置具体航班时间。",
    ],
    warnings: ["未查询实时航班、票价、签证或入境要求，请在订票前向机场和承运航司核验。"],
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

  if (normalizedQuery.mode === "driving") return makeDrivingResult(city, normalizedQuery);
  if (normalizedQuery.mode === "rail") return makeRailResult(city, normalizedQuery);
  return makeFlightResult(city, normalizedQuery);
}

export function calculateReachableCities(
  query: ReachabilityQuery,
  sortMode: SortMode = "travel",
): ReachableCity[] {
  const candidates = query.mode === "flight" ? FLIGHT_CITIES : CITIES;
  const results = candidates.map((city) => calculateCity(city, query)).filter(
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
