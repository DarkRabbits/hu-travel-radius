import { describe, expect, it } from "vitest";
import { createCustomOrigin, isShanghaiOrigin, looksLikeCoordinateInput, parseCoordinateInput } from "./origin";

describe("custom origins", () => {
  it("parses longitude and latitude in either order", () => {
    expect(parseCoordinateInput("121.4997, 31.2397")).toEqual({ lng: 121.4997, lat: 31.2397 });
    expect(parseCoordinateInput("31.2397，121.4997")).toEqual({ lng: 121.4997, lat: 31.2397 });
  });

  it("rejects coordinates outside Shanghai", () => {
    expect(parseCoordinateInput("120.1551, 30.2741")).toBeNull();
    expect(looksLikeCoordinateInput("120.1551, 30.2741")).toBe(true);
    expect(looksLikeCoordinateInput("世纪大道100号")).toBe(false);
  });

  it("creates a complete origin for driving and rail calculations", () => {
    const origin = createCustomOrigin({
      name: "浦东美术馆",
      area: "浦东新区",
      address: "滨江大道2777号",
      lng: 121.5077,
      lat: 31.2389,
    });

    expect(origin.id).toContain("custom-");
    expect(origin.stationMinutes["上海虹桥站"]).toBeGreaterThan(0);
    expect(origin.stationMinutes["上海站"]).toBeGreaterThan(0);
    expect(origin.stationMinutes["上海南站"]).toBeGreaterThan(0);
    expect(isShanghaiOrigin(origin)).toBe(true);
  });
});
