import type { MetadataRoute } from "next";

import { INDUSTRY_SLUGS, NO_HUB_INDUSTRIES } from "@/lib/companies/industries";
import { EDITORIAL_POLICY_UPDATED_ISO } from "@/lib/editorial";
import { guides } from "@/lib/guides";
import { GIFT_LEVELS, RETIREMENT_LEVELS } from "@/lib/longtail/amount-levels";
import { BONUS_LEVELS } from "@/lib/longtail/bonus-levels";
import { INCOME_LEVELS } from "@/lib/longtail/levels";
import { MONTHLY_LEVELS } from "@/lib/longtail/monthly-levels";
import { PAGE_UPDATED_ISO } from "@/lib/seo/page-updates";
import { siteConfig } from "@/lib/site-config";
import { tools } from "@/lib/tools-registry";

/**
 * 動的サイトマップ生成。静的ページ + 全ツール + 業種ハブを対象にする。
 *
 * 個別の企業ページ（/companies/[slug]・約1,555枚）は、あえてサイトマップに載せない。
 * テンプレート的で薄いため Google に「Crawled - currently not indexed」と判断されやすく、
 * 大量に送信するとクロール予算とサイト品質評価を薄めてしまうため。
 * これらは noindex ではなく（index 許可のまま）、企業一覧・業種ハブからの内部リンクで
 * 引き続きクロール可能で、価値があると判断されたページは自然にインデックスされる。
 * 年収データはより内容の厚い業種ハブ（33枚）と一覧に集約して露出させる。
 *
 * lastModified はビルド時刻ではなく「本文・リンク・構造化データに意味のある変更が本番に出た日」を使う。
 * 値はページに表示している最終更新日と同じ情報源から引く（ずれを防ぐため、ここに日付を直接書かない）。
 * - ツール: lib/tools-registry.ts の updatedISO
 * - ガイド: lib/guides.ts の updatedISO
 * - それ以外: lib/seo/page-updates.ts の PAGE_UPDATED_ISO
 * 内容を変えたページだけ、その情報源の日付を更新すること。
 */
const U = PAGE_UPDATED_ISO;
const d = (iso: string) => new Date(iso);

type Entry = { path: string; priority: number; lastModified: Date };

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: Entry[] = [
    { path: "/", priority: 1.0, lastModified: d(U.home) },
    { path: "/tools", priority: 0.9, lastModified: d(U.tools) },
    { path: "/companies", priority: 0.8, lastModified: d(U.companies) },
    { path: "/about", priority: 0.3, lastModified: d(U.about) },
    {
      path: "/editorial-policy",
      priority: 0.3,
      lastModified: d(EDITORIAL_POLICY_UPDATED_ISO),
    },
    { path: "/methodology", priority: 0.3, lastModified: d(U.methodology) },
    { path: "/disclaimer", priority: 0.2, lastModified: d(U.disclaimer) },
    {
      path: "/privacy-policy",
      priority: 0.2,
      lastModified: d(U.privacyPolicy),
    },
    { path: "/terms", priority: 0.2, lastModified: d(U.terms) },
    { path: "/contact", priority: 0.2, lastModified: d(U.contact) },
  ];

  const toolPages: Entry[] = tools.map((tool) => ({
    path: tool.href,
    priority: tool.sitemapPriority,
    lastModified: d(tool.updatedISO),
  }));

  const industryPages: Entry[] = Object.entries(INDUSTRY_SLUGS)
    .filter(([name]) => !NO_HUB_INDUSTRIES.has(name))
    .map(([, slug]) => ({
      path: `/companies/industry/${slug}`,
      priority: 0.7,
      lastModified: d(U.companyData),
    }));

  const guidePages: Entry[] = [
    { path: "/guides", priority: 0.6, lastModified: d(U.guidesIndex) },
    ...guides.map((g) => ({
      path: g.href,
      priority: 0.7,
      lastModified: new Date(g.updatedISO),
    })),
  ];

  const longtailPages: Entry[] = [
    { path: "/take-home", priority: 0.6, lastModified: d(U.takeHomeIndex) },
    { path: "/furusato", priority: 0.6, lastModified: d(U.furusatoIndex) },
    ...INCOME_LEVELS.flatMap((l) => [
      {
        path: `/take-home/${l.slug}`,
        priority: 0.6,
        lastModified: d(U.takeHomeIncome),
      },
      {
        path: `/furusato/${l.slug}`,
        priority: 0.6,
        lastModified: d(U.furusatoIncome),
      },
    ]),
    { path: "/monthly", priority: 0.6, lastModified: d(U.monthly) },
    ...MONTHLY_LEVELS.map((l) => ({
      path: `/monthly/${l.slug}`,
      priority: 0.6,
      lastModified: d(U.monthly),
    })),
    ...GIFT_LEVELS.map((l) => ({
      path: `/gift-tax/${l.slug}`,
      priority: 0.6,
      lastModified: d(U.amount),
    })),
    ...RETIREMENT_LEVELS.map((l) => ({
      path: `/retirement-tax/${l.slug}`,
      priority: 0.6,
      lastModified: d(U.amount),
    })),
    ...BONUS_LEVELS.map((l) => ({
      path: `/bonus/${l.slug}`,
      priority: 0.6,
      lastModified: d(U.bonus),
    })),
  ];

  return [
    ...staticPages,
    ...toolPages,
    ...industryPages,
    ...guidePages,
    ...longtailPages,
  ].map((page) => ({
    url: `${siteConfig.url}${page.path}`,
    lastModified: page.lastModified,
    changeFrequency: "weekly",
    priority: page.priority,
  }));
}
