import { SHANGHAI_ORIGINS, type ShanghaiOrigin, type ShanghaiStation } from "@/data/origins";
import { haversineKilometers } from "./geo";

interface Coordinate {
  lng: number;
  lat: number;
}

interface CustomOriginInput extends Coordinate {
  name: string;
  area: string;
  address: string;
}

const STATION_COORDINATES: Record<ShanghaiStation, Coordinate> = {
  上海虹桥站: { lng: 121.327, lat: 31.2006 },
  上海站: { lng: 121.4556, lat: 31.2495 },
  上海南站: { lng: 121.4296, lat: 31.1546 },
};
const SHANGHAI_STATIONS = Object.keys(STATION_COORDINATES) as ShanghaiStation[];

export const FAVORITE_ORIGINS_STORAGE_KEY = "hu-travel:favorite-origins:v1";
export const MAX_FAVORITE_ORIGINS = 8;

export function isShanghaiCoordinate(lng: number, lat: number): boolean {
  return lng >= 120.8 && lng <= 122.2 && lat >= 30.6 && lat <= 31.9;
}

export function parseCoordinateInput(value: string): Coordinate | null {
  const matches = value.trim().match(/-?\d{2,3}(?:\.\d+)?/g);
  if (!matches || matches.length !== 2) return null;

  const first = Number(matches[0]);
  const second = Number(matches[1]);
  if (!Number.isFinite(first) || !Number.isFinite(second)) return null;
  if (isShanghaiCoordinate(first, second)) return { lng: first, lat: second };
  if (isShanghaiCoordinate(second, first)) return { lng: second, lat: first };
  return null;
}

export function looksLikeCoordinateInput(value: string): boolean {
  return /^\s*-?\d{2,3}(?:\.\d+)?\s*[,，\s]\s*-?\d{2,3}(?:\.\d+)?\s*$/.test(value);
}

function estimateStationMinutes(origin: Coordinate, station: Coordinate): number {
  const distance = haversineKilometers(origin, station);
  return Math.max(8, Math.min(95, Math.round(12 + distance * 2.55)));
}

export function createCustomOrigin(input: CustomOriginInput): ShanghaiOrigin {
  if (!isShanghaiCoordinate(input.lng, input.lat)) {
    throw new Error("ORIGIN_OUTSIDE_SHANGHAI");
  }

  const nearestPreset = [...SHANGHAI_ORIGINS].sort(
    (first, second) => haversineKilometers(input, first) - haversineKilometers(input, second),
  )[0];
  const stationMinutes = Object.fromEntries(
    Object.entries(STATION_COORDINATES).map(([station, coordinate]) => [
      station,
      estimateStationMinutes(input, coordinate),
    ]),
  ) as Record<ShanghaiStation, number>;

  return {
    id: `custom-${input.lng.toFixed(5)}-${input.lat.toFixed(5)}`,
    name: input.name.trim().slice(0, 48) || "自定义出发点",
    area: input.area.trim().slice(0, 32) || "上海市",
    address: input.address.trim().slice(0, 120) || `${input.lng.toFixed(6)}, ${input.lat.toFixed(6)}`,
    lng: Number(input.lng.toFixed(6)),
    lat: Number(input.lat.toFixed(6)),
    driveOffsetMinutes: nearestPreset.driveOffsetMinutes,
    stationMinutes,
  };
}

export function isShanghaiOrigin(value: unknown): value is ShanghaiOrigin {
  if (!value || typeof value !== "object") return false;
  const origin = value as Partial<ShanghaiOrigin>;
  return (
    typeof origin.id === "string" &&
    typeof origin.name === "string" &&
    typeof origin.area === "string" &&
    typeof origin.address === "string" &&
    typeof origin.lng === "number" && Number.isFinite(origin.lng) &&
    typeof origin.lat === "number" && Number.isFinite(origin.lat) &&
    isShanghaiCoordinate(origin.lng, origin.lat) &&
    typeof origin.driveOffsetMinutes === "number" && Number.isFinite(origin.driveOffsetMinutes) &&
    Boolean(origin.stationMinutes) &&
    SHANGHAI_STATIONS.every((station) => {
      const minutes = origin.stationMinutes?.[station];
      return typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0;
    })
  );
}

export function sameOrigin(first: ShanghaiOrigin, second: ShanghaiOrigin): boolean {
  return (
    first.id === second.id ||
    (Math.abs(first.lng - second.lng) < 0.00001 && Math.abs(first.lat - second.lat) < 0.00001)
  );
}
