import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { formatManYen } from "@/lib/format";
import {
  MONTHLY_LEVELS,
  monthlyBreakdown,
} from "@/lib/longtail/monthly-levels";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

const title = "月収別の手取り早見表｜額面15万〜100万円の毎月の手取り";
const description =
  "月収（額面・総支給）15万〜100万円の毎月の手取り額を一覧で確認。各月収のページで、健康保険・厚生年金・雇用保険・所得税・住民税の内訳と、年収換算・逆算を解説しています。";

export const metadata: Metadata = pageMetadata({
  title,
  description,
  path: "/monthly",
});

const rows = MONTHLY_LEVELS.map((l) => ({
  ...l,
  ...monthlyBreakdown(l.amount),
}));

export default function MonthlyHubPage() {
  return (
    <Container className="py-10">
      <JsonLd
        data={itemListJsonLd(
          MONTHLY_LEVELS.map((l) => ({
            name: `月収${l.man}万円の手取り`,
            url: `${siteConfig.url}/monthly/${l.slug}`,
          })),
        )}
      />
      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "月収別の手取り", href: "/monthly" },
        ]}
      />
      <h1 className="mt-4 text-2xl font-bold sm:text-3xl">
        月収別の手取り早見表
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        月収（額面・総支給）ごとの毎月の手取りの目安です（東京都の協会けんぽ令和8年度料率・独身・40歳未満・賞与なしの概算）。金額を選ぶと、引かれるものの内訳や、手取りから額面への逆算を確認できます。年収で調べる場合は
        <Link href="/take-home" className="text-primary underline">
          年収別の手取り一覧
        </Link>
        をご覧ください。
      </p>

      <div className="mt-8 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                月収（額面）
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                社会保険料
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                税金
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                手取り
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                手取り率
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="border-b last:border-b-0">
                <th scope="row" className="px-3 py-2.5 text-left font-medium">
                  <Link
                    href={`/monthly/${row.slug}`}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {row.man}万円
                  </Link>
                </th>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatManYen(row.socialInsurance, 1)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatManYen(row.incomeTax + row.residentTax, 1)}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                  {formatManYen(row.net, 1)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {row.netRate.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        ※
        税金は所得税（年税額÷12の概算）と住民税（前年も同じ月収の場合）の合計です。社会人1年目は住民税が引かれないため、手取りはその分多くなります。
      </p>
    </Container>
  );
}
