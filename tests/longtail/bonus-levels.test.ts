import { describe, expect, it } from "vitest";

import {
  adjacentBonusLevels,
  BONUS_LEVELS,
  bonusBreakdown,
  getBonusLevel,
  grossForNet,
} from "@/lib/longtail/bonus-levels";
import { bonusRowFor } from "@/lib/calculators/bonus-take-home/reference";

describe("bonus-levels", () => {
  it("スラッグは重複せず、昇順に並ぶ", () => {
    const mans = BONUS_LEVELS.map((l) => l.man);
    expect(new Set(mans).size).toBe(mans.length);
    expect([...mans].sort((a, b) => a - b)).toEqual(mans);
  });

  it("存在しないスラッグは undefined", () => {
    expect(getBonusLevel("70")?.amount).toBe(700_000);
    expect(getBonusLevel("71")).toBeUndefined();
  });

  it("前後の額面を返す", () => {
    expect(adjacentBonusLevels(10).prev).toBeUndefined();
    expect(adjacentBonusLevels(70).prev?.man).toBe(60);
    expect(adjacentBonusLevels(70).next?.man).toBe(75);
    expect(adjacentBonusLevels(300).next).toBeUndefined();
  });

  it("基準条件の手取りはツールの早見表と一致する", () => {
    for (const amount of [500_000, 700_000, 1_000_000]) {
      expect(bonusBreakdown(amount).netBonus).toBe(
        bonusRowFor(amount).netBonus,
      );
    }
  });

  it("月給が高いほど手取りは減る（または同じ）", () => {
    const low = bonusBreakdown(700_000, { monthlySalary: 200_000 });
    const high = bonusBreakdown(700_000, { monthlySalary: 600_000 });
    expect(high.netBonus).toBeLessThanOrEqual(low.netBonus);
  });

  it("40歳以上は介護保険料の分だけ手取りが減る", () => {
    expect(bonusBreakdown(700_000, { isOver40: true }).netBonus).toBeLessThan(
      bonusBreakdown(700_000).netBonus,
    );
  });

  it("逆算した額面で、手取りが目標以上になる", () => {
    for (const target of [100_000, 500_000, 700_000, 3_000_000]) {
      const gross = grossForNet(target);
      expect(bonusBreakdown(gross).netBonus).toBeGreaterThanOrEqual(target);
      expect(bonusBreakdown(gross - 2_000).netBonus).toBeLessThan(target);
      expect(gross % 1_000).toBe(0);
    }
  });
});
