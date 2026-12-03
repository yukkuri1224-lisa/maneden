import { describe, expect, it } from "vitest";

import { calculateGiftTax } from "@/lib/calculators/gift-tax";
import {
  adjacentGiftLevels,
  adjacentRetirementLevels,
  getGiftLevel,
  getRetirementLevel,
  GIFT_LEVELS,
  giftBoth,
  giftSplitTotal,
  RETIREMENT_LEVELS,
  retirementByYears,
  taxFreeYears,
} from "@/lib/longtail/amount-levels";

describe("贈与税の金額別", () => {
  it("スラッグは重複せず昇順", () => {
    const m = GIFT_LEVELS.map((l) => l.man);
    expect(new Set(m).size).toBe(m.length);
    expect([...m].sort((a, b) => a - b)).toEqual(m);
    expect(getGiftLevel("1000")?.amount).toBe(10_000_000);
    expect(getGiftLevel("999")).toBeUndefined();
    expect(adjacentGiftLevels(100).prev).toBeUndefined();
    expect(adjacentGiftLevels(5000).next).toBeUndefined();
  });

  it("国税庁の計算例と一致する（特例500万円→48.5万円、一般500万円→53万円）", () => {
    expect(giftBoth(5_000_000).special.taxAmount).toBe(485_000);
    expect(giftBoth(5_000_000).general.taxAmount).toBe(530_000);
  });

  it("110万円以下は非課税", () => {
    expect(giftBoth(1_100_000).special.taxAmount).toBe(0);
    expect(giftBoth(1_000_000).general.taxAmount).toBe(0);
  });

  it("分割すると税額は一括以下になり、1年分割は一括と同じ", () => {
    expect(giftSplitTotal(10_000_000, 1)).toBe(
      calculateGiftTax({ amount: 10_000_000, giftType: "special" }).taxAmount,
    );
    expect(giftSplitTotal(10_000_000, 5)).toBeLessThan(
      giftSplitTotal(10_000_000, 1),
    );
  });
});

describe("退職金の金額別", () => {
  it("スラッグは重複せず昇順", () => {
    const m = RETIREMENT_LEVELS.map((l) => l.man);
    expect(new Set(m).size).toBe(m.length);
    expect([...m].sort((a, b) => a - b)).toEqual(m);
    expect(getRetirementLevel("2000")?.amount).toBe(20_000_000);
    expect(getRetirementLevel("2001")).toBeUndefined();
    expect(adjacentRetirementLevels(100).prev).toBeUndefined();
  });

  it("勤続が長いほど税額は減る（または同じ）", () => {
    const rows = retirementByYears(20_000_000);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].totalTax).toBeLessThanOrEqual(rows[i - 1].totalTax);
    }
  });

  it("非課税になる勤続年数：2000万円→38年（800万＋70万×18＝2,060万円）", () => {
    expect(taxFreeYears(20_000_000)).toBe(38);
    expect(taxFreeYears(800_000)).toBe(1);
    expect(taxFreeYears(1_000_000)).toBe(3);
  });
});
