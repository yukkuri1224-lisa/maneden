/**
 * ロングテール用の「金額別」ページ（贈与税・退職金）の定義と計算。
 * /gift-tax/{万円}・/retirement-tax/{万円} の静的ページで使用する。
 *
 * 検索の実態（ラッコキーワード・2026-12-04）：
 * - 贈与税：「贈与税1000万円」1,900、「贈与税500万円」1,600、「贈与税200万円 いくら」720、
 *   「贈与税300万円 いくら」720、「贈与税3000万円 いくら」590、「贈与税100万円」480 など
 * - 退職金：「退職金2000万 税金」480、「退職金1000万」320、「退職金3000万」320、
 *   「退職金100万 税金」320 など
 * これらはツール1枚（/tools/gift-tax・/tools/retirement-tax）で 87〜98 位だった。
 *
 * 数値はすべて calculateGiftTax / calculateRetirementTax から作る（手書きの数値は置かない）。
 */
import { calculateGiftTax } from "@/lib/calculators/gift-tax";
import {
  calculateRetirementTax,
  retirementDeduction,
} from "@/lib/calculators/retirement-tax";

export interface AmountLevel {
  /** 万円 */
  man: number;
  /** 円 */
  amount: number;
  /** URL スラッグ（万円の数値） */
  slug: string;
}

function toLevels(values: number[]): AmountLevel[] {
  return values.map((man) => ({
    man,
    amount: man * 10_000,
    slug: String(man),
  }));
}

function adjacent(levels: AmountLevel[], man: number) {
  const idx = levels.findIndex((l) => l.man === man);
  return {
    prev: idx > 0 ? levels[idx - 1] : undefined,
    next: idx >= 0 && idx < levels.length - 1 ? levels[idx + 1] : undefined,
  };
}

/* ---------- 贈与税 ---------- */

export const GIFT_LEVELS: AmountLevel[] = toLevels([
  100, 110, 120, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000, 1500, 2000,
  3000, 5000,
]);

const GIFT_BY_SLUG = new Map(GIFT_LEVELS.map((l) => [l.slug, l]));
export const getGiftLevel = (slug: string) => GIFT_BY_SLUG.get(slug);
export const adjacentGiftLevels = (man: number) => adjacent(GIFT_LEVELS, man);

/** 特例贈与（父母・祖父母→18歳以上の子・孫）と一般贈与の両方を計算する */
export function giftBoth(amount: number) {
  return {
    special: calculateGiftTax({ amount, giftType: "special" }),
    general: calculateGiftTax({ amount, giftType: "general" }),
  };
}

/**
 * 同じ総額を N 年に均等に分けて贈与した場合の税額合計（特例贈与）。
 * 暦年課税の基礎控除（年110万円）を毎年使う前提の単純な比較で、
 * 相続開始前の贈与の加算（生前贈与加算）は考慮しない。
 */
export function giftSplitTotal(
  amount: number,
  years: number,
  giftType: "special" | "general" = "special",
): number {
  // 1年あたりは1,000円単位に丸め、端数は最後の年に寄せる
  const per = Math.floor(amount / years / 1_000) * 1_000;
  const last = amount - per * (years - 1);
  let total = 0;
  for (let i = 0; i < years; i++) {
    total += calculateGiftTax({
      amount: i === years - 1 ? last : per,
      giftType,
    }).taxAmount;
  }
  return total;
}

/* ---------- 退職金 ---------- */

export const RETIREMENT_LEVELS: AmountLevel[] = toLevels([
  100, 200, 300, 500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000,
]);

const RETIREMENT_BY_SLUG = new Map(RETIREMENT_LEVELS.map((l) => [l.slug, l]));
export const getRetirementLevel = (slug: string) =>
  RETIREMENT_BY_SLUG.get(slug);
export const adjacentRetirementLevels = (man: number) =>
  adjacent(RETIREMENT_LEVELS, man);

/** 表に並べる勤続年数 */
export const SERVICE_YEARS = [3, 5, 10, 15, 20, 25, 30, 35, 38, 40];

/** 一般の従業員（役員でない）として、勤続年数ごとの税額と手取りを求める */
export function retirementByYears(amount: number) {
  return SERVICE_YEARS.map((years) => ({
    years,
    ...calculateRetirementTax({
      amount,
      yearsOfService: years,
      isExecutive: false,
    }),
  }));
}

/** 退職金に税金がかからなくなる最短の勤続年数（退職所得控除 ≥ 退職金）。50年以内に無ければ null */
export function taxFreeYears(amount: number): number | null {
  for (let y = 1; y <= 50; y++) {
    if (retirementDeduction(y) >= amount) return y;
  }
  return null;
}
