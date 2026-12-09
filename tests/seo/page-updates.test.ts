import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { NATIONAL_AVERAGE_SALARY } from "@/lib/constants/national-salary";
import { guides } from "@/lib/guides";
import {
  formatJaDate,
  PAGE_UPDATED_ISO,
  toJstDateTime,
} from "@/lib/seo/page-updates";
import { siteConfig } from "@/lib/site-config";
import { tools } from "@/lib/tools-registry";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function lastmodOf(path: string): string | undefined {
  const entry = sitemap().find((e) => e.url === `${siteConfig.url}${path}`);
  const lm = entry?.lastModified;
  return lm instanceof Date ? lm.toISOString().slice(0, 10) : undefined;
}

describe("page-updates", () => {
  it("formatJaDate は表示用の日本語の日付を返す", () => {
    expect(formatJaDate("2026-08-12")).toBe("2026年8月12日");
    expect(formatJaDate("2026-12-03")).toBe("2026年12月3日");
    expect(() => formatJaDate("2026/12/03")).toThrow();
  });

  it("toJstDateTime は日本時間の0時を返す", () => {
    expect(toJstDateTime("2026-12-05")).toBe("2026-12-05T00:00:00+09:00");
  });

  it("すべての日付が ISO 形式で、未来の日付を含まない", () => {
    const all = [
      ...Object.values(PAGE_UPDATED_ISO),
      ...tools.map((t) => t.updatedISO),
      ...guides.map((g) => g.updatedISO),
    ];
    for (const iso of all) {
      expect(iso).toMatch(ISO);
      expect(new Date(iso).getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it("ガイドの表示用の更新日と ISO の更新日が一致する", () => {
    for (const g of guides) expect(g.updated).toBe(formatJaDate(g.updatedISO));
  });
});

describe("sitemap の lastmod は表示している最終更新日と同じ情報源から出る", () => {
  it("ツール", () => {
    for (const t of tools) expect(lastmodOf(t.href)).toBe(t.updatedISO);
  });

  it("ガイド", () => {
    for (const g of guides) expect(lastmodOf(g.href)).toBe(g.updatedISO);
  });

  it("固定ページ", () => {
    expect(lastmodOf("/")).toBe(PAGE_UPDATED_ISO.home);
    expect(lastmodOf("/about")).toBe(PAGE_UPDATED_ISO.about);
    expect(lastmodOf("/contact")).toBe(PAGE_UPDATED_ISO.contact);
    expect(lastmodOf("/take-home/500")).toBe(PAGE_UPDATED_ISO.takeHomeIncome);
    expect(lastmodOf("/companies/industry/chemicals")).toBe(
      PAGE_UPDATED_ISO.companyData,
    );
  });
});

describe("全国平均給与（企業ページの比較の基準）", () => {
  it("国税庁の令和7年分の公表値（487万円）と出典を持つ", () => {
    expect(NATIONAL_AVERAGE_SALARY.value).toBe(4_870_000);
    expect(NATIONAL_AVERAGE_SALARY.year).toBe("令和7年分");
    expect(NATIONAL_AVERAGE_SALARY.sourceUrl).toMatch(
      /^https:\/\/www\.nta\.go\.jp\//,
    );
  });
});
