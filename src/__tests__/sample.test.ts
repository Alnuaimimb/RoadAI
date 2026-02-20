import { describe, it, expect } from "vitest";
import { cn, formatPlate, formatRelativeTime } from "@/lib/utils";

describe("utils", () => {
  it("cn merges classes correctly", () => {
    const result = cn("px-2 py-1", "px-4");
    expect(result).toBe("py-1 px-4");
  });

  it("formatPlate formats correctly", () => {
    expect(formatPlate("abc123")).toBe("ABC123");
    expect(formatPlate("ab-c 123")).toBe("AB C 123");
  });

  it("formatRelativeTime returns Arabic current-time label for recent", () => {
    const now = new Date();
    expect(formatRelativeTime(now)).toBe("الآن");
  });
});
