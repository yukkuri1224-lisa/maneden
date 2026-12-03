import { describe, expect, it } from "vitest";

import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
import {
  adjacentMonthlyLevels,
  getMonthlyLevel,
  grossForMonthlyNet,
  MONTHLY_LEVELS,
  monthlyBreakdown,
} from "@/lib/longtail/monthly-levels";

describe("monthly-levels", () => {
  it("スラッグは重複せず、昇順に並ぶ", () => {
    const mans = MONTHLY_LEVELS.map((l) => l.man);
    expect(new Set(mans).size).toBe(mans.length);
    expect([...mans].sort((a, b) => a - b)).toEqual(mans);
    expect(mans).toContain(34);
    expect(mans).toContain(44);
  });

  it("存在しないスラッグは undefined", () => {
    expect(getMonthlyLevel("34")?.amount).toBe(340_000);
    expect(getMonthlyLevel("14")).toBeUndefined();
    expect(getMonthlyLevel("51")).toBeUndefined();
  });

  it("前後の月収を返す", () => {
    expect(adjacentMonthlyLevels(15).prev).toBeUndefined();
    expect(adjacentMonthlyLevels(34).prev?.man).toBe(33);
    expect(adjacentMonthlyLevels(50).next?.man).toBe(55);
    expect(adjacentMonthlyLevels(100).next).toBeUndefined();
  });

  it("内訳の合計と手取りが額面に一致する", () => {
    const r = monthlyBreakdown(340_000);
    expect(r.socialInsurance + r.incomeTax + r.residentTax + r.net).toBe(
      340_000,
    );
    expect(
      r.healthInsurance + r.pensionInsurance + r.employmentInsurance,
    ).toBeCloseTo(r.socialInsurance, -1);
  });

  it("年収ベースの計算（月収×12）の 1/12 と一致する", () => {
    const annual = calculateSalaryTakeHome({
      income: 340_000 * 12,
      isOver40: false,
      hasSpouse: false,
      dependents: 0,
    });
    expect(
      Math.abs(monthlyBreakdown(340_000).net * 12 - annual.netIncome),
    ).toBeLessThan(12 * 3);
  });

  it("40歳以上は手取りが減り、配偶者控除があると増える", () => {
    const base = monthlyBreakdown(340_000).net;
    expect(monthlyBreakdown(340_000, { isOver40: true }).net).toBeLessThan(
      base,
    );
    expect(monthlyBreakdown(340_000, { hasSpouse: true }).net).toBeGreaterThan(
      base,
    );
  });

  it("逆算した額面で、手取りが目標以上になる最小の額", () => {
    for (const target of [150_000, 300_000, 440_000, 1_000_000]) {
      const gross = grossForMonthlyNet(target);
      expect(monthlyBreakdown(gross).net).toBeGreaterThanOrEqual(target);
      expect(monthlyBreakdown(gross - 1_000).net).toBeLessThan(target);
    }
  });
});
