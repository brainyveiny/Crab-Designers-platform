import { describe, it, expect } from "vitest";
import {
  cn,
  relativeTime,
  shortDate,
  fullDate,
  truncate,
  initials,
  compactNumber,
  formatPercent,
  avatarColor,
  groupBy,
  clamp,
} from "./utils";

describe("utils", () => {
  describe("cn", () => {
    it("merges class names correctly", () => {
      expect(cn("px-2", "py-1")).toBe("px-2 py-1");
      expect(cn("px-2", { "text-red-500": true, "bg-blue-500": false })).toBe(
        "px-2 text-red-500"
      );
    });

    it("handles conflicting tailwind classes", () => {
      expect(cn("p-4", "p-2")).toBe("p-2");
    });
  });

  describe("truncate", () => {
    it("truncates strings longer than maxLength", () => {
      expect(truncate("Hello World", 8)).toBe("Hello W…");
    });

    it("leaves shorter strings untouched", () => {
      expect(truncate("Hello", 10)).toBe("Hello");
    });
  });

  describe("initials", () => {
    it("extracts up to 2 uppercase initials", () => {
      expect(initials("Alex Chen")).toBe("AC");
      expect(initials("Priya")).toBe("P");
      expect(initials("John Michael Doe")).toBe("JM");
    });
  });

  describe("compactNumber", () => {
    it("formats thousands with K suffix", () => {
      expect(compactNumber(1500)).toBe("1.5K");
      expect(compactNumber(999)).toBe("999");
    });

    it("formats millions with M suffix", () => {
      expect(compactNumber(2500000)).toBe("2.5M");
    });
  });

  describe("formatPercent", () => {
    it("formats percentage with default 1 decimal place", () => {
      expect(formatPercent(62.456)).toBe("62.5%");
      expect(formatPercent(100)).toBe("100.0%");
    });
  });

  describe("avatarColor", () => {
    it("returns consistent hex color for same name", () => {
      const color1 = avatarColor("Alex Chen");
      const color2 = avatarColor("Alex Chen");
      expect(color1).toBe(color2);
      expect(color1.startsWith("#")).toBe(true);
    });
  });

  describe("groupBy", () => {
    it("groups array elements by key function", () => {
      const items = [
        { type: "a", val: 1 },
        { type: "b", val: 2 },
        { type: "a", val: 3 },
      ];
      const grouped = groupBy(items, (i) => i.type);
      expect(grouped["a"]).toHaveLength(2);
      expect(grouped["b"]).toHaveLength(1);
    });
  });

  describe("clamp", () => {
    it("clamps value between min and max", () => {
      expect(clamp(15, 0, 10)).toBe(10);
      expect(clamp(-5, 0, 10)).toBe(0);
      expect(clamp(5, 0, 10)).toBe(5);
    });
  });

  describe("dates", () => {
    it("formats shortDate consistently", () => {
      const d = new Date(2026, 9, 20); // Oct 20, 2026
      expect(shortDate(d)).toBe("Oct 20");
    });

    it("formats fullDate consistently", () => {
      const d = new Date(2026, 9, 20);
      expect(fullDate(d)).toBe("October 20, 2026");
    });

    it("formats relativeTime for recent date", () => {
      const now = new Date();
      expect(relativeTime(now)).toBe("just now");
    });
  });
});
