import { describe, expect, it } from "vitest";
import { formatMoney, parseNonNegativeDecimal } from "./decimal.js";

describe("parseNonNegativeDecimal", () => {
  it("parses integers and decimals", () => {
    expect(parseNonNegativeDecimal("0")).toBe(0);
    expect(parseNonNegativeDecimal("12.5")).toBe(12.5);
    expect(parseNonNegativeDecimal("3,14")).toBeCloseTo(3.14);
  });

  it("rejects negative values", () => {
    expect(Number.isNaN(parseNonNegativeDecimal("-1"))).toBe(true);
  });
});

describe("formatMoney", () => {
  it("formats finite numbers", () => {
    expect(formatMoney(10)).toMatch(/10/);
    expect(formatMoney("2.5")).toMatch(/2/);
  });

  it("handles invalid input", () => {
    expect(formatMoney("x")).toBe("—");
  });
});
