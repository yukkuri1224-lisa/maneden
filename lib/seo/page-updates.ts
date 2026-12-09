/**
 * ページ（またはページ群）の「最終更新日」の唯一の情報源。
 *
 * ページに表示する最終更新日・構造化データの dateModified・sitemap.xml の lastmod は
 * すべてここ（ツールは lib/tools-registry.ts の updatedISO、ガイドは lib/guides.ts）から引く。
 * 値は「本文・リンク・構造化データに意味のある変更が本番に出た日」（日本時間）。
 * デザインだけの変更や、内容を変えない日付だけの更新ではここを変えない。
 * Google は lastmod を「一貫して正確な場合」にだけ使う:
 * https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
 *
 * 2026-12-09 に git の履歴（main へのマージ日）と照合して全ページの値を見直した。
 */
export const PAGE_UPDATED_ISO = {
  /** トップ（PR #10 でトップの文言を刷新） */
  home: "2026-12-03",
  /** ツール一覧 */
  tools: "2026-08-05",
  /** 企業の平均年収ランキング（一覧）。PR #1 で業種ハブのない業種の一覧を追加 */
  companies: "2026-12-03",
  /** 企業ページ・業種ハブ（全国平均給与を令和7年分に更新） */
  companyData: "2026-12-09",
  /** お金のガイド（一覧） */
  guidesIndex: "2026-08-11",
  /** 運営者情報（収益源の記載を実態に合わせて修正） */
  about: "2026-12-09",
  /** 計算方法と検証 */
  methodology: "2026-11-27",
  /** 免責事項（監修不在・税務相談でない旨を追記） */
  disclaimer: "2026-08-16",
  /** プライバシーポリシー（AdSense の Cookie の説明を追記） */
  privacyPolicy: "2026-08-12",
  /** 利用規約 */
  terms: "2026-08-01",
  /** お問い合わせ（誤りの報告の手順を追記、PR #1） */
  contact: "2026-12-03",
  /** 年収別の手取り一覧（月収別への導線を追加、PR #12） */
  takeHomeIndex: "2026-12-03",
  /** 年収別ふるさと納税 上限額一覧 */
  furusatoIndex: "2026-08-13",
  /** 年収別の手取り（/take-home/{年収}）。PR #15 で手取りの流れ図と出典表を追加 */
  takeHomeIncome: "2026-12-05",
  /** 年収別ふるさと納税（/furusato/{年収}）。令和8年分の税制改正を反映 */
  furusatoIncome: "2026-11-27",
  /** 月収別の手取り（一覧と /monthly/{月収}） */
  monthly: "2026-12-03",
  /** 額面別ボーナス手取り（/bonus/{額面}） */
  bonus: "2026-12-03",
  /** 金額別の贈与税・退職金（/gift-tax/{額}・/retirement-tax/{額}） */
  amount: "2026-12-04",
} as const satisfies Record<string, string>;

/** "2026-08-12" → "2026年8月12日"（表示用） */
export function formatJaDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`invalid ISO date: ${iso}`);
  return `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日`;
}

/** "2026-08-12" → "2026-08-12T00:00:00+09:00"（構造化データ用） */
export function toJstDateTime(iso: string): string {
  return `${iso}T00:00:00+09:00`;
}
