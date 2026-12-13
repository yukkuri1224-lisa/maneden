// 一般配偶者の配偶者控除・配偶者特別控除。金額は万円、列は本人の合計所得別。
// https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1191.htm
// https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1195.htm
// https://www.city.kaizuka.lg.jp/faq/zei/shiminzei/koujyo.html
const bands = [
  [95, 38, 26, 13],
  [100, 36, 24, 12],
  [105, 31, 21, 11],
  [110, 26, 18, 9],
  [115, 21, 14, 7],
  [120, 16, 11, 6],
  [125, 11, 8, 4],
  [130, 6, 4, 2],
  [133, 3, 2, 1],
] as const;

export function spouseAllowance(
  totalIncome: number,
  tax: "income" | "resident",
  spouseIncome = 0,
): number {
  if (totalIncome > 10_000_000) return 0;
  const column =
    totalIncome <= 9_000_000 ? 1 : totalIncome <= 9_500_000 ? 2 : 3;
  const row =
    tax === "resident" && spouseIncome <= 1_000_000
      ? ([100, 33, 22, 11] as const)
      : bands.find(([max]) => spouseIncome <= max * 10_000);
  return row ? row[column] * 10_000 : 0;
}
