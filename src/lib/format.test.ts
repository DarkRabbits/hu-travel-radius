import { describe, expect, it } from "vitest";
import { formatMinutes, nextSaturdayAtEight } from "./format";

describe("format helpers", () => {
  it("formats minutes into readable Chinese", () => {
    expect(formatMinutes(45)).toBe("45分钟");
    expect(formatMinutes(125)).toBe("2小时5分钟");
    expect(formatMinutes(1500)).toBe("1天1小时");
  });

  it("returns the next Saturday at 08:00", () => {
    const value = nextSaturdayAtEight(new Date("2026-08-19T10:00:00+08:00"));
    expect(value).toBe("2026-08-22T08:00");
  });
});
