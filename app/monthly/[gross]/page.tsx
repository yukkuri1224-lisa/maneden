import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { BreakdownBar } from "@/components/common/BreakdownBar";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { TaxYearNote } from "@/components/common/ToolMeta";
import { buttonVariants } from "@/components/ui/button";
import { formatManYen } from "@/lib/format";
import { getIncomeLevel } from "@/lib/longtail/levels";
import {
  adjacentMonthlyLevels,
  getMonthlyLevel,
  grossForMonthlyNet,
  MONTHLY_LEVELS,
  monthlyBreakdown,
} from "@/lib/longtail/monthly-levels";
import { articleJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import {
  formatJaDate,
  PAGE_UPDATED_ISO,
  toJstDateTime,
} from "@/lib/seo/page-updates";

export const dynamicParams = false;

export function generateStaticParams() {
  return MONTHLY_LEVELS.map((l) => ({ gross: l.slug }));
}

const PUBLISHED = "2026-12-03T00:00:00+09:00";
const MODIFIED = toJstDateTime(PAGE_UPDATED_ISO.monthly);

const yen = (v: number) => `${Math.round(v).toLocaleString("ja-JP")}円`;
/** 1万円未満は円で、それ以上は万円（小数1桁）で表す（「0.0万円」を避ける） */
const amt = (v: number) => (v < 10_000 ? yen(v) : formatManYen(v, 1));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ gross: string }>;
}): Promise<Metadata> {
  const { gross } = await params;
  const level = getMonthlyLevel(gross);
  if (!level) return {};
  const r = monthlyBreakdown(level.amount);
  return pageMetadata({
    title: `月収${level.man}万円の手取りは約${formatManYen(
      r.net,
      1,
    )}｜額面から引かれる税金と社会保険料`,
    description: `月収（額面・総支給）${level.man}万円の手取りは約${formatManYen(
      r.net,
      1,
    )}（手取り率約${r.netRate.toFixed(
      0,
    )}%）。健康保険・厚生年金・雇用保険・所得税・住民税の毎月の内訳、年収換算、40歳以上や配偶者がいる場合の違いを計算しました。`,
    path: `/monthly/${gross}`,
    type: "article",
    publishedTime: PUBLISHED,
    modifiedTime: MODIFIED,
  });
}

export default async function MonthlyLevelPage({
  params,
}: {
  params: Promise<{ gross: string }>;
}) {
  const { gross } = await params;
  const level = getMonthlyLevel(gross);
  if (!level) notFound();

  const r = monthlyBreakdown(level.amount);
  const over40 = monthlyBreakdown(level.amount, { isOver40: true });
  const withSpouse = monthlyBreakdown(level.amount, { hasSpouse: true });
  const firstYearNet = r.net + r.residentTax;
  const grossNeeded = grossForMonthlyNet(level.amount);
  const annualMan = level.man * 12;
  const annualPage = getIncomeLevel(String(Math.round(annualMan / 50) * 50));
  const { prev, next } = adjacentMonthlyLevels(level.man);
  const toolHref = `/tools/salary-take-home?inc=${level.amount * 12}`;

  const faqs = [
    {
      question: `月収${level.man}万円の手取りはいくらですか？`,
      answer: `額面（総支給）${level.man}万円の手取りは約${formatManYen(
        r.net,
        1,
      )}（手取り率約${r.netRate.toFixed(
        1,
      )}%）です。社会保険料が約${amt(r.socialInsurance)}、所得税が約${amt(r.incomeTax)}、住民税が約${amt(r.residentTax)}引かれます（東京都・独身・40歳未満・賞与なしの概算）。`,
    },
    {
      question: `手取りで月${level.man}万円ほしい場合、額面はいくら必要ですか？`,
      answer: `同じ条件で、月収（額面）およそ${formatManYen(
        grossNeeded,
        1,
      )}が必要です。手取りは額面のおよそ75〜80%のため、手取りから額面を逆算するときは0.75〜0.8で割るのが目安です。`,
    },
    {
      question: `月収${level.man}万円は年収にするといくらですか？`,
      answer: `賞与がない場合、年収（額面）は${annualMan.toLocaleString(
        "ja-JP",
      )}万円です。年間の手取りは約${formatManYen(
        r.net * 12,
        0,
      )}になります。賞与がある場合は、その分だけ年収が上がります。`,
    },
    {
      question: "社会人1年目は手取りが多いのはなぜですか？",
      answer: `住民税は前年の所得に対してかかるため、前年に所得がない1年目は住民税が引かれません。月収${level.man}万円では、住民税の約${yen(
        r.residentTax,
      )}がない分、手取りは約${formatManYen(firstYearNet, 1)}になります。`,
    },
    {
      question: "この手取りは給与明細と一致しますか？",
      answer:
        "社会保険料は標準報酬月額の等級表で計算しているため、東京都の協会けんぽ加入者ならほぼ一致します。所得税は年税額を12で割った概算で、毎月の源泉徴収税額（月額表）とは数百円〜数千円ずれることがあり、年末調整で精算されます。",
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={articleJsonLd({
          headline: `月収${level.man}万円の手取りはいくら？`,
          description: `月収（額面）${level.man}万円の手取り額と、社会保険料・所得税・住民税の毎月の内訳。`,
          url: `${siteConfig.url}/monthly/${gross}`,
          datePublished: PUBLISHED,
          dateModified: MODIFIED,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "月収別の手取り", href: "/monthly" },
          { name: `月収${level.man}万円`, href: `/monthly/${gross}` },
        ]}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        令和8年度の料率・税制で計算・最終更新：
        {formatJaDate(PAGE_UPDATED_ISO.monthly)}
      </p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        月収{level.man}万円の手取りはいくら？
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7">
        <strong className="text-foreground">
          月収（額面）{level.man}万円の手取りは約{formatManYen(r.net, 1)}
          （手取り率{r.netRate.toFixed(1)}%）です。
        </strong>{" "}
        毎月、社会保険料 約{amt(r.socialInsurance)}・所得税 約{amt(r.incomeTax)}
        ・住民税 約{amt(r.residentTax)}
        が差し引かれます（東京都の協会けんぽ・独身・40歳未満・賞与なしの概算）。
      </p>

      <div className="mt-6 rounded-md border bg-card p-6 text-center sm:p-8">
        <p className="text-sm text-muted-foreground">毎月の手取り（目安）</p>
        <p className="mt-1 text-4xl font-bold text-primary tabular-nums sm:text-5xl">
          約{formatManYen(r.net, 1)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          年収換算 {annualMan.toLocaleString("ja-JP")}万円／年間の手取り 約
          {formatManYen(r.net * 12, 0)}
        </p>
      </div>

      <h2 className="mt-10 text-lg font-bold">
        月収{level.man}万円から毎月引かれるものの内訳
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <tbody>
            <tr className="border-b">
              <th scope="row" className="px-4 py-3 text-left font-medium">
                額面（総支給）
              </th>
              <td className="px-4 py-3 text-right tabular-nums">
                {yen(level.amount)}
              </td>
            </tr>
            {[
              ["健康保険（子ども・子育て支援金を含む）", r.healthInsurance],
              ["厚生年金", r.pensionInsurance],
              ["雇用保険", r.employmentInsurance],
              ["所得税（復興特別所得税を含む・概算）", r.incomeTax],
              ["住民税", r.residentTax],
            ].map(([label, value]) => (
              <tr key={label as string} className="border-b">
                <th
                  scope="row"
                  className="px-4 py-3 text-left font-medium text-muted-foreground"
                >
                  {label}
                </th>
                <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                  −{yen(value as number)}
                </td>
              </tr>
            ))}
            <tr className="bg-muted/40">
              <th scope="row" className="px-4 py-3 text-left font-bold">
                手取り
              </th>
              <td className="px-4 py-3 text-right font-bold tabular-nums">
                約{yen(r.net)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 rounded-md border p-4">
        <BreakdownBar
          formatValue={(v) => formatManYen(v, 1)}
          segments={[
            { label: "手取り", value: r.net, colorClass: "bg-chart-1" },
            {
              label: "社会保険料",
              value: r.socialInsurance,
              colorClass: "bg-chart-2",
            },
            { label: "所得税", value: r.incomeTax, colorClass: "bg-chart-4" },
            { label: "住民税", value: r.residentTax, colorClass: "bg-chart-3" },
          ]}
        />
      </div>

      <h2 className="mt-10 text-lg font-bold">
        条件によって月収{level.man}万円の手取りはどう変わる？
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                条件
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                毎月の手取り
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                基本との差
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: "基本（独身・40歳未満）", net: r.net },
              { label: "40歳以上（介護保険料あり）", net: over40.net },
              { label: "配偶者控除の対象の配偶者あり", net: withSpouse.net },
              { label: "社会人1年目（住民税なし）", net: firstYearNet },
            ].map((row) => (
              <tr key={row.label} className="border-b last:border-b-0">
                <th scope="row" className="px-3 py-2.5 text-left font-medium">
                  {row.label}
                </th>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                  {yen(row.net)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {row.net === r.net
                    ? "—"
                    : `${row.net > r.net ? "+" : "−"}${yen(Math.abs(row.net - r.net))}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">標準報酬月額</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {formatManYen(r.standardMonthly, 1)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            社会保険料の計算に使う等級の額
          </p>
        </div>
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">
            手取り{level.man}万円に必要な額面
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            約{formatManYen(grossNeeded, 1)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">同じ条件での逆算</p>
        </div>
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">年収換算（賞与なし）</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {annualMan.toLocaleString("ja-JP")}万円
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            年間の手取り 約{formatManYen(r.net * 12, 0)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href={toolHref} className={cn(buttonVariants({ size: "lg" }))}>
          扶養・年齢・都道府県を変えて計算する
          <ArrowRight className="size-4" />
        </Link>
        {annualPage && (
          <Link
            href={`/take-home/${annualPage.slug}`}
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            年収{annualPage.man}万円の手取りを見る
            <ArrowRight className="size-4" />
          </Link>
        )}
      </div>

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">
            月収{level.man}万円の手取りの計算方法
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              毎月の手取りは、
              <strong className="text-foreground">
                額面（総支給）から社会保険料・所得税・住民税を差し引いた金額
              </strong>
              です。社会保険料は、月収をもとに決まる標準報酬月額（月収
              {level.man}万円なら{formatManYen(r.standardMonthly, 1)}
              ）に料率を掛けて、会社と折半します。本人負担は毎月約
              {yen(r.socialInsurance)}です。
            </p>
            <p>
              所得税は、給与所得控除・基礎控除・社会保険料控除などを引いた課税所得にかかり、毎月の給与から源泉徴収されます。このページでは年税額を12で割った約
              {yen(r.incomeTax)}
              を目安にしています。住民税は前年の所得に対してかかり、6月から翌年5月まで毎月約
              {yen(r.residentTax)}が引かれます。
            </p>
            <p>
              この結果、月収{level.man}万円の手取りは約{yen(r.net)}（手取り率
              {r.netRate.toFixed(1)}%）です。
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">よくあるご質問</h2>
          <dl className="mt-4 space-y-4 text-sm">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="font-semibold">{faq.question}</dt>
                <dd className="mt-1 text-muted-foreground">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav
          aria-label="他の月収の手取り"
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm"
        >
          {prev ? (
            <Link
              href={`/monthly/${prev.slug}`}
              className="font-medium text-primary hover:underline"
            >
              ← 月収{prev.man}万円の手取り
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/monthly"
            className="text-muted-foreground hover:underline"
          >
            月収別の手取り一覧
          </Link>
          {next ? (
            <Link
              href={`/monthly/${next.slug}`}
              className="font-medium text-primary hover:underline"
            >
              月収{next.man}万円の手取り →
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <section
          aria-label="計算の前提と出典"
          className="rounded-md border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground"
        >
          <p>
            本ページは、協会けんぽ令和8年度・東京都の健康保険料率（子ども・子育て支援金を含む）と標準報酬月額の等級表、厚生年金保険料率18.3%、雇用保険の一般の事業の本人負担率をもとにした、独身・扶養なし・賞与なしの会社員の概算です。所得税は年税額を12で割った値、住民税は前年も同じ月収だった場合の月額です。
          </p>
          <p className="mt-1">
            <TaxYearNote kind="salary" />
          </p>
          <p className="mt-1">
            計算根拠：
            <a
              href="https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/r08/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              協会けんぽ 令和8年度の都道府県別保険料率
            </a>
            ／
            <a
              href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国税庁 No.1410 給与所得控除
            </a>
            ／
            <a
              href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              No.2260 所得税の税率
            </a>
            。詳しくは
            <Link href="/methodology" className="underline">
              計算方法と検証
            </Link>
            と
            <Link href="/disclaimer" className="underline">
              免責事項
            </Link>
            をご確認ください。
          </p>
        </section>
      </div>
    </Container>
  );
}
