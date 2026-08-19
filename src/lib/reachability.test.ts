import { describe, expect, it } from "vitest";
import { CITY_BY_ID } from "@/data/cities";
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
