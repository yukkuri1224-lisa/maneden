/**
 * ロングテール用の「ボーナス額面」定義と、額面ごとの計算。
 * /bonus/{額面の万円} の静的ページで使用する。
 *
 * 検索の実態（ラッコキーワード・2026-12 時点）では「ボーナス70万 手取り」「ボーナス50万手取り」
 * のような額面ごとの検索が月数百〜2,000件ずつあり、ツール 1 枚（/tools/bonus-take-home）
 * では 70〜95 位にとどまっていた。年収別ページ（/take-home/{年収}）が 30〜50 位台に入っている
 * ことから、額面ごとに答えを持つページを用意する。
 *
 * 数値はすべて calculateBonusTakeHome から作る（手書きの数値は置かない）。
 */
import { calculateBonusTakeHome } from "@/lib/calculators/bonus-take-home";
import { BONUS_TABLE_MONTHLY_SALARY } from "@/lib/calculators/bonus-take-home/reference";

/** ページを作る額面（万円）。検索のある額面を中心に、10万〜300万円 */
export const BONUS_MAN_VALUES: number[] = [
  10, 20, 30, 40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150, 200,
  250, 300,
];

export interface BonusLevel {
  /** 万円 */
  man: number;
  /** 円 */
  amount: number;
  /** URL スラッグ（万円の数値） */
  slug: string;
}

export const BONUS_LEVELS: BonusLevel[] = BONUS_MAN_VALUES.map((man) => ({
  man,
  amount: man * 10_000,
  slug: String(man),
}));

const LEVEL_BY_SLUG = new Map(BONUS_LEVELS.map((l) => [l.slug, l]));

export function getBonusLevel(slug: string): BonusLevel | undefined {
  return LEVEL_BY_SLUG.get(slug);
}

export function adjacentBonusLevels(man: number): {
  prev?: BonusLevel;
  next?: BonusLevel;
} {
  const idx = BONUS_MAN_VALUES.indexOf(man);
  return {
    prev: idx > 0 ? BONUS_LEVELS[idx - 1] : undefined,
    next:
      idx >= 0 && idx < BONUS_LEVELS.length - 1
        ? BONUS_LEVELS[idx + 1]
        : undefined,
  };
}

/** ページの基準条件（早見表と同じ：月給30万円・40歳未満・扶養なし・東京都） */
export function bonusBreakdown(
  amount: number,
  opts: { monthlySalary?: number; isOver40?: boolean } = {},
) {
  return calculateBonusTakeHome({
    bonus: amount,
    monthlySalary: opts.monthlySalary ?? BONUS_TABLE_MONTHLY_SALARY,
    isOver40: opts.isOver40 ?? false,
    dependents: 0,
  });
}

/** 月給による違いを見せる行（万円） */
export const MONTHLY_SALARY_VARIANTS_MAN = [20, 30, 40, 50, 60];

/**
 * 手取りが target 円になる額面を求める（基準条件）。
 * 手取りは額面に対して単調増加なので二分探索で 1,000 円単位まで詰め、
 * 手取りが target 以上になる最小の額面（1,000円単位）を返す。
 */
export function grossForNet(target: number): number {
  let lo = 0;
  let hi = Math.max(1_000, Math.ceil(target * 2));
  while (bonusBreakdown(hi).netBonus < target) hi *= 2;
  while (hi - lo > 1_000) {
    const mid = Math.floor((lo + hi) / 2);
    if (bonusBreakdown(mid).netBonus >= target) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 1_000) * 1_000;
}

/** 厚生年金の標準賞与額の上限（1回あたり）。超えた部分に厚生年金保険料はかからない */
export const BONUS_PENSION_CAP_YEN = 1_500_000;
