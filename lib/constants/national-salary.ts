/**
 * 全国の平均給与（国税庁「民間給与実態統計調査」）。
 * 企業の平均年収を全国平均と比較するための基準値（税金・社会保険の計算には使わない）。
 * 最新の公表値に合わせて value / year / sourceUrl を更新すること（毎年9月下旬に前年分が公表される）。
 *
 * 令和7年分の調査結果の概要（国税庁・一次資料、確認日: 2026年12月9日）:
 * 「1年を通じて勤務した給与所得者数は、5,163万人 … その平均給与は487万円（同1.9％増、91千円の増加）」
 * https://www.nta.go.jp/publication/statistics/kokuzeicho/minkan/gaiyou/2025.htm
 * 公表値は万円単位（487万円）のため、value もその値（4,870,000円）とする。
 */
export const NATIONAL_AVERAGE_SALARY = {
  /** 平均給与（円）。令和7年分＝487万円（1年を通じて勤務した給与所得者） */
  value: 4_870_000,
  /** 対象年（公表区分） */
  year: "令和7年分",
  source: "国税庁「民間給与実態統計調査」",
  sourceUrl:
    "https://www.nta.go.jp/publication/statistics/kokuzeicho/minkan/gaiyou/2025.htm",
} as const;
