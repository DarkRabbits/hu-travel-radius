import { describe, expect, it } from "vitest";
import { CITY_BY_ID } from "@/data/cities";
import { FLIGHT_CITIES } from "@/data/flight-cities";
import { DEFAULT_ORIGIN } from "@/data/origins";
import {
  calculateCity,
  calculateReachableCities,
  sumTimeSegments,
  type ReachabilityQuery,
} from "./reachability";

const baseQuery: ReachabilityQuery = {
  origin: DEFAULT_ORIGIN,
  mode: "driving",
  totalMinutes: 12 * 60,
  minimumStayMinutes: 2 * 60,
};

describe("reachability engine", () => {
  it("keeps a closed time budget", () => {
    const city = CITY_BY_ID.get("suzhou");
    expect(city).toBeDefined();
    const result = calculateCity(city!, baseQuery);

    expect(result).not.toBeNull();
    expect(result!.roundTripMinutes + result!.stayMinutes).toBe(baseQuery.totalMinutes);
    expect(sumTimeSegments(result!.outbound) + sumTimeSegments(result!.inbound)).toBe(result!.roundTripMinutes);
  });

  it("requires the configured minimum stay", () => {
    const city = CITY_BY_ID.get("nanjing");
    expect(city).toBeDefined();
    const result = calculateCity(city!, { ...baseQuery, minimumStayMinutes: 240 });

    expect(result).not.toBeNull();
    expect(result!.stayMinutes).toBeLessThan(240);
    expect(result!.reachable).toBe(false);
  });

  it("uses a complete door-to-door rail calculation", () => {
    const city = CITY_BY_ID.get("hangzhou");
    expect(city).toBeDefined();
    const result = calculateCity(city!, { ...baseQuery, mode: "rail", departureAt: "2026-08-22T08:00" });

    expect(result).not.toBeNull();
    expect(result!.outbound.map((segment) => segment.kind)).toEqual([
      "local_transfer",
      "station_buffer",
      "train",
      "local_transfer",
    ]);
    expect(result!.roundTripMinutes + result!.stayMinutes).toBe(baseQuery.totalMinutes);
  });

  it("uses a complete door-to-door flight calculation", () => {
    const city = FLIGHT_CITIES.find((item) => item.id === "flight-tokyo");
    expect(city).toBeDefined();
    const result = calculateCity(city!, {
      ...baseQuery,
      mode: "flight",
      totalMinutes: 72 * 60,
      departureAt: "2026-08-22T08:00",
    });

    expect(result).not.toBeNull();
    expect(result!.outbound.map((segment) => segment.kind)).toEqual([
      "airport_transfer",
      "airport_buffer",
      "flight",
      "airport_transfer",
    ]);
    expect(result!.roundTripMinutes + result!.stayMinutes).toBe(72 * 60);
    expect(result!.reachable).toBe(true);
  });

  it("includes an explicit connection allowance when the route model needs one", () => {
    const city = FLIGHT_CITIES.find((item) => item.id === "flight-sao-paulo");
    expect(city).toBeDefined();
    const result = calculateCity(city!, { ...baseQuery, mode: "flight", totalMinutes: 168 * 60 });

    expect(result).not.toBeNull();
    expect(result!.outbound.find((segment) => segment.kind === "connection_buffer")?.minutes).toBe(240);
    expect(result!.inbound.find((segment) => segment.kind === "connection_buffer")?.minutes).toBe(240);
  });

  it("returns global flight destinations for a week-long budget", () => {
    const results = calculateReachableCities({ ...baseQuery, mode: "flight", totalMinutes: 168 * 60 });
    expect(results.length).toBeGreaterThan(50);
    expect(results.some((result) => result.city.id === "flight-london")).toBe(true);
    expect(results.some((result) => result.city.id === "flight-sydney")).toBe(true);
    expect(results.some((result) => result.city.id === "flight-new-york")).toBe(true);
  });

  it("replaces reference driving time with live route durations", () => {
    const city = CITY_BY_ID.get("suzhou");
    expect(city).toBeDefined();
    const liveDriving = new Map([
      ["suzhou", { outboundMinutes: 80, inboundMinutes: 90, calculatedAt: "2026-08-19T12:00:00.000Z" }],
    ]);
    const result = calculateCity(city!, { ...baseQuery, liveDriving });

    expect(result!.source).toBe("amap");
    expect(result!.outbound[0].minutes).toBe(80);
    expect(result!.inbound[0].minutes).toBe(90);
  });

  it("sorts reachable cities by travel time by default", () => {
    const results = calculateReachableCities(baseQuery);
    expect(results.length).toBeGreaterThan(0);
    for (let index = 1; index < results.length; index += 1) {
      expect(results[index].roundTripMinutes).toBeGreaterThanOrEqual(results[index - 1].roundTripMinutes);
    }
  });
});
