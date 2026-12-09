import type { LucideIcon } from "lucide-react";

export type ToolStatus = "live" | "coming-soon";

export interface ToolCategory {
  /** カテゴリ識別子 */
  id: string;
  /** 表示名 */
  name: string;
}

export interface Tool {
  /** URL のパスセグメント兼識別子（例: "freelance-tax"） */
  id: string;
  /** ページへのパス（例: "/tools/freelance-tax"） */
  href: string;
  /** 正式名称（h1・meta 用） */
  title: string;
  /** ナビ・カード用の短い名称 */
  shortTitle: string;
  /** 一言説明 */
  description: string;
  /** カテゴリ ID（ToolCategory.id） */
  category: string;
  /** lucide アイコンコンポーネント */
  icon: LucideIcon;
  /** 公開状態 */
  status: ToolStatus;
  /** sitemap の priority（0.0〜1.0） */
  sitemapPriority: number;
  /**
   * 最終更新日（ISO・日本時間）。ページの表示・sitemap の lastmod に使う。
   * 本文・リンクに意味のある変更が本番に出た日だけ更新する（lib/seo/page-updates.ts 参照）。
   */
  updatedISO: string;
}
