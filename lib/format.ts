/** 金額を「1,234,567円」形式に整形 */
export function formatYen(value: number): string {
  return `${Math.round(value).toLocaleString("ja-JP")}円`;
}

/** 金額を「123.4万円」形式に整形 */
export function formatManYen(value: number, digits = 1): string {
  return `${(value / 10_000).toLocaleString("ja-JP", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}万円`;
}

/** 大きな金額を「1億2,000万円」形式に整形（相続・資産など億単位向け） */
export function formatOkuMan(value: number): string {
  const rounded = Math.max(0, Math.round(value));
  const oku = Math.floor(rounded / 100_000_000);
  const man = Math.round((rounded % 100_000_000) / 10_000);
  if (oku > 0 && man > 0) return `${oku}億${man.toLocaleString("ja-JP")}万円`;
  if (oku > 0) return `${oku}億円`;
  return `${man.toLocaleString("ja-JP")}万円`;
}

/** 割合を「61.2%」形式に整形 */
export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

/**
 * 決算期を「2026年3月期」形式に整形する。
 * ISO 日付（例 "2026-03-31"）は年月に変換し、既に整形済みの文字列はそのまま返す。
 */
export function formatFiscalYear(raw?: string): string | undefined {
  if (!raw) return undefined;
  const iso = raw.match(/^(\d{4})-(\d{2})/);
  if (iso) return `${iso[1]}年${Number(iso[2])}月期`;
  return raw;
}

/**
 * 企業名の表示用。全角英数字・全角記号・全角スペースを半角にそろえる（NFKC）。
 * 元データ（lib/companies）は有価証券報告書の表記のまま変えない。
 */
export function formatCompanyName(name: string): string {
  return name.normalize("NFKC");
}

/**
 * 検索結果のタイトル用の短い企業名。
 * 「株式会社」などの法人格を前後から外し、検索されやすい呼び名（例「ラクス」「マツダ」）にそろえる。
 * 外すと空になる場合や、法人格が名前の途中にある場合は、表示用の名前のまま返す。
 */
export function shortCompanyName(name: string): string {
  const display = formatCompanyName(name).trim();
  const short = display
    .replace(/^(?:株式会社|有限会社|合同会社)\s*/, "")
    .replace(/\s*(?:株式会社|有限会社|合同会社)$/, "")
    .trim();
  return short || display;
}
