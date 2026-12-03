/**
 * ロングテール用の「月収（額面）」定義と、月収ごとの計算。
 * /monthly/{月収の万円} の静的ページで使用する。
 *
 * 検索の実態（ラッコキーワード・2026-12-03）では「額面34万 手取り」「総支給32万 手取り」
 * 「44万手取り」のように月収単位の検索が各 590〜720 件/月あるが、受け皿がなく年収の一覧
 * （/take-home）に落ちて 82〜94 位だった。月収ごとに答えを持つページを用意する。
 *
 * 計算は calculateSalaryTakeHome（年収ベース）に「月収 × 12（賞与なし）」を渡し、12 で割る。
 * - 社会保険料は標準報酬月額の等級で決まるため、毎月の額と一致する
 * - 所得税は年税額 ÷ 12 の概算（毎月の源泉徴収は月額表によるため多少ずれ、年末調整で精算される）
 * - 住民税は前年の所得に対してかかる。前年も同じ月収だった場合の月額（年額 ÷ 12）として示す
 */
import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
import { standardHealthRemuneration } from "@/lib/constants/insurance-rates";

/** ページを作る月収（万円）。15万〜50万円は1万円刻み、それ以上は検索のある額 */
export const MONTHLY_MAN_VALUES: number[] = [
  ...Array.from({ length: 36 }, (_, i) => 15 + i),
  55,
  60,
  70,
  80,
  100,
];

export interface MonthlyLevel {
  /** 万円 */
  man: number;
  /** 円 */
  amount: number;
  /** URL スラッグ（万円の数値） */
  slug: string;
}

export const MONTHLY_LEVELS: MonthlyLevel[] = MONTHLY_MAN_VALUES.map((man) => ({
  man,
  amount: man * 10_000,
  slug: String(man),
}));

const LEVEL_BY_SLUG = new Map(MONTHLY_LEVELS.map((l) => [l.slug, l]));

export function getMonthlyLevel(slug: string): MonthlyLevel | undefined {
  return LEVEL_BY_SLUG.get(slug);
}

export function adjacentMonthlyLevels(man: number): {
  prev?: MonthlyLevel;
  next?: MonthlyLevel;
} {
  const idx = MONTHLY_MAN_VALUES.indexOf(man);
  return {
    prev: idx > 0 ? MONTHLY_LEVELS[idx - 1] : undefined,
    next:
      idx >= 0 && idx < MONTHLY_LEVELS.length - 1
        ? MONTHLY_LEVELS[idx + 1]
        : undefined,
  };
}

export interface MonthlyBreakdown {
  /** 月収（額面・円） */
  gross: number;
  /** 社会保険料（月額） */
  socialInsurance: number;
  healthInsurance: number;
  pensionInsurance: number;
  employmentInsurance: number;
  /** 所得税（月額・概算） */
  incomeTax: number;
  /** 住民税（月額・前年も同じ月収の場合） */
  residentTax: number;
  /** 手取り（月額） */
  net: number;
  /** 手取り率（%） */
  netRate: number;
  /** 健康保険の標準報酬月額 */
  standardMonthly: number;
}

/** 月収（額面・円）から毎月の手取りの内訳を求める（東京都・協会けんぽ） */
export function monthlyBreakdown(
  gross: number,
  opts: { isOver40?: boolean; hasSpouse?: boolean } = {},
): MonthlyBreakdown {
  const r = calculateSalaryTakeHome({
    income: gross * 12,
    isOver40: opts.isOver40 ?? false,
    hasSpouse: opts.hasSpouse ?? false,
    dependents: 0,
  });
  const m = (v: number) => Math.round(v / 12);
  const socialInsurance = m(r.socialInsurance);
  const incomeTax = m(r.incomeTax);
  const residentTax = m(r.residentTax);
  const net = gross - socialInsurance - incomeTax - residentTax;
  return {
    gross,
    socialInsurance,
    healthInsurance: m(r.healthInsurance),
    pensionInsurance: m(r.pensionInsurance),
    employmentInsurance: m(r.employmentInsurance),
    incomeTax,
    residentTax,
    net,
    netRate: gross > 0 ? (net / gross) * 100 : 0,
    standardMonthly: standardHealthRemuneration(gross),
  };
}

/**
 * 毎月の手取りが target 円以上になる、最小の月収（額面・1,000円単位）を求める。
 * 標準報酬月額の等級の境目で手取りがわずかに逆転することがあるため、
 * 二分探索ではなく 1,000 円刻みで前から探す（範囲が小さいので十分速い）。
 */
export function grossForMonthlyNet(target: number): number {
  const start = Math.max(0, Math.floor(target / 1_000) * 1_000);
  for (let g = start; g <= target * 3; g += 1_000) {
    if (monthlyBreakdown(g).net >= target) return g;
  }
  return Math.ceil((target * 3) / 1_000) * 1_000;
}
