import { expect, it } from "vitest";
import { budget, examples, monthlyPayslip, parseYen } from "./budget";

it("月平均の手取りは万円表示に丸めず、円で予算に渡す", () => {
  const { net } = monthlyPayslip(220000);
  expect(net).toBe(177907);
  expect(budget(net, examples.一人暮らし, 30000)).toEqual({
    total: 126000,
    balance: 51907,
    savings: 30000,
    annual: 360000,
    free: 21907,
  });
});
it("手取りを超える支出でも貯金額を負にしない", () => {
  expect(budget(100000, examples.一人暮らし, 10000)).toMatchObject({
    balance: -26000,
    savings: 0,
    annual: 0,
    free: 0,
  });
  expect(budget(126000, examples.一人暮らし, 30000)).toMatchObject({
    balance: 0,
    savings: 0,
    free: 0,
  });
});
it("端数まで貯金できて、残額を超えない", () => {
  expect(budget(126501, examples.一人暮らし, 5000)).toMatchObject({
    balance: 501,
    savings: 501,
    free: 0,
    annual: 6012,
  });
});
it("全角数字と桁区切りを受け付け、負数と小数、桁超過を拒否する", () => {
  expect(parseYen("６０，０００")).toBe(60000);
  expect(parseYen("")).toBe(0);
  for (const text of ["-1", "1.5", "10,00", "1億", "10000000"])
    expect(parseYen(text)).toBeNull();
});

it("月給15万〜50万円の全段階で明細と手取りが一致する", () => {
  for (let gross = 150000; gross <= 500000; gross += 10000) {
    const { net, insurance, taxes } = monthlyPayslip(gross);
    expect(net + insurance + taxes).toBe(gross);
    expect(taxes).toBeGreaterThanOrEqual(0);
    expect(insurance).toBeGreaterThan(0);
  }
  expect(monthlyPayslip(220000)).toEqual({
    net: 177907,
    insurance: 32318,
    taxes: 9775,
  });
});
