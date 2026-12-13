import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";

export const homes = ["実家", "一人暮らし", "社員寮"] as const;
export type Home = (typeof homes)[number];
export const costs = [
  "家賃",
  "食費",
  "水道・光熱費",
  "通信費",
  "その他",
] as const;
export type Expenses = Record<(typeof costs)[number], number>;

// 比較のための入力例。実測値や統計上の平均ではない。
export const examples: Record<Home, Expenses> = {
  実家: {
    家賃: 30000,
    食費: 15000,
    "水道・光熱費": 0,
    通信費: 6000,
    その他: 20000,
  },
  一人暮らし: {
    家賃: 60000,
    食費: 30000,
    "水道・光熱費": 10000,
    通信費: 6000,
    その他: 20000,
  },
  社員寮: {
    家賃: 25000,
    食費: 25000,
    "水道・光熱費": 5000,
    通信費: 6000,
    その他: 20000,
  },
};

export function monthlyPayslip(gross: number) {
  const { netIncome, socialInsurance } = calculateSalaryTakeHome({
    income: gross * 12,
    prefecture: "tokyo",
    isOver40: false,
    hasSpouse: false,
    dependents: 0,
  });
  const net = Math.round(netIncome / 12);
  const insurance = Math.round(socialInsurance / 12);
  // 月平均の端数を税の行に寄せ、表示した3行から手取りを再現できるようにする。
  return { net, insurance, taxes: gross - net - insurance };
}

export function budget(net: number, expenses: Expenses, goal: number) {
  const total = costs.reduce((sum, key) => sum + expenses[key], 0);
  const balance = net - total;
  const savings = Math.max(0, Math.min(goal, balance));
  return {
    total,
    balance,
    savings,
    annual: savings * 12,
    free: Math.max(0, balance - savings),
  };
}

export function parseYen(raw: string) {
  const normalized = raw.normalize("NFKC").trim();
  if (!/^(?:\d{0,7}|\d{1,3}(?:,\d{3}){1,2})$/.test(normalized)) return null;
  const amount = Number(normalized.replaceAll(",", ""));
  return amount <= 9999999 ? amount : null;
}
