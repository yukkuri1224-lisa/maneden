import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { estimateDonation } from "@/lib/longtail/furusato-estimate";
import { formatYen } from "@/lib/format";
import { INCOME_LEVELS } from "@/lib/longtail/levels";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

const title =
  "ふるさと納税の年収別上限額｜独身・共働きと配偶者の収入がない場合";
const description =
  "年収300万〜1,500万円のふるさと納税 控除上限額（独身・共働きと配偶者の収入がない場合）を一覧で確認。各年収のページで自己負担2,000円で寄付できる額の計算方法と注意点を解説しています。";

export const metadata: Metadata = pageMetadata({
  title,
  description,
  path: "/furusato",
});

const rows = INCOME_LEVELS.map((level) => ({
  ...level,
  limit: estimateDonation(level.income).limit,
  spouse: estimateDonation(level.income, true).limit,
}));

export default function FurusatoHubPage() {
  return (
    <Container className="py-10">
      <JsonLd
        data={itemListJsonLd(
          INCOME_LEVELS.map((l) => ({
            name: `年収${l.man}万円のふるさと納税上限額`,
            url: `${siteConfig.url}/furusato/${l.slug}`,
          })),
        )}
      />
      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "年収別ふるさと納税", href: "/furusato" },
        ]}
      />
      <h1 className="mt-4 text-2xl font-bold sm:text-3xl">
        年収別 ふるさと納税 上限額一覧
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        年収300万〜1,500万円の会社員について、自己負担2,000円に収まる寄付額の目安を比較できます。東京都・40歳未満・扶養親族なしの想定です。年収を選ぶと、高校生の子がいる場合も確認できます。
      </p>
      <p className="mt-3 max-w-2xl text-sm leading-6">
        共働きの場合は、寄付する本人の年収でそれぞれ確認してください。たとえば夫婦の年収が
        <Link href="/furusato/500" className="text-primary underline">
          500万円
        </Link>
        と
        <Link href="/furusato/300" className="text-primary underline">
          300万円
        </Link>
        なら、各自の行を使います。独身・共働きの列は配偶者控除・配偶者特別控除がない場合です。
      </p>

      <div className="mt-8 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/60">
              <th className="px-2 py-3 text-left font-semibold sm:px-4">
                年収（額面）
              </th>
              <th className="px-2 py-3 text-right font-semibold sm:px-4">
                独身・共働き
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-right font-semibold sm:px-4"
              >
                配偶者の収入なし
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.slug}
                className={i % 2 === 1 ? "bg-muted/30" : undefined}
              >
                <th
                  scope="row"
                  className="px-2 py-2.5 text-left font-medium sm:px-4"
                >
                  <Link
                    href={`/furusato/${r.slug}`}
                    className="text-primary underline underline-offset-2"
                  >
                    年収{r.man}万円
                  </Link>
                </th>
                <td className="px-2 py-2.5 text-right tabular-nums sm:px-4">
                  {formatYen(r.limit)}
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums sm:px-4">
                  {formatYen(r.spouse)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        家族構成や社会保険料を反映した上限額は
        <Link href="/tools/furusato-tax" className="text-primary underline">
          ふるさと納税の上限額シミュレーター
        </Link>
        で計算できます。
      </p>
    </Container>
  );
}
