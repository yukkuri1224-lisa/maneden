import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { BreakdownBar } from "@/components/common/BreakdownBar";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { buttonVariants } from "@/components/ui/button";
import { BONUS_TABLE_MONTHLY_SALARY } from "@/lib/calculators/bonus-take-home/reference";
import { formatManYen } from "@/lib/format";
import {
  adjacentBonusLevels,
  BONUS_LEVELS,
  BONUS_PENSION_CAP_YEN,
  bonusBreakdown,
  getBonusLevel,
  grossForNet,
  MONTHLY_SALARY_VARIANTS_MAN,
} from "@/lib/longtail/bonus-levels";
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
  return BONUS_LEVELS.map((l) => ({ amount: l.slug }));
}

const PUBLISHED = "2026-12-03T00:00:00+09:00";
const MODIFIED = toJstDateTime(PAGE_UPDATED_ISO.bonus);

const yen = (v: number) => `${Math.round(v).toLocaleString("ja-JP")}円`;
const baseMonthlyMan = BONUS_TABLE_MONTHLY_SALARY / 10_000;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ amount: string }>;
}): Promise<Metadata> {
  const { amount } = await params;
  const level = getBonusLevel(amount);
  if (!level) return {};
  const r = bonusBreakdown(level.amount);
  return pageMetadata({
    title: `ボーナス${level.man}万円の手取りは約${formatManYen(
      r.netBonus,
      1,
    )}｜社会保険料・所得税の内訳`,
    description: `ボーナス（賞与）額面${level.man}万円の手取りは約${formatManYen(
      r.netBonus,
      1,
    )}（手取り率約${r.netRate.toFixed(
      0,
    )}%・月給${baseMonthlyMan}万円の目安）。健康保険・厚生年金・雇用保険・所得税の内訳と、月給や年齢による違いを一覧にしました。`,
    path: `/bonus/${amount}`,
    type: "article",
    publishedTime: PUBLISHED,
    modifiedTime: MODIFIED,
  });
}

export default async function BonusLevelPage({
  params,
}: {
  params: Promise<{ amount: string }>;
}) {
  const { amount } = await params;
  const level = getBonusLevel(amount);
  if (!level) notFound();

  const r = bonusBreakdown(level.amount);
  const over40 = bonusBreakdown(level.amount, { isOver40: true });
  const variants = MONTHLY_SALARY_VARIANTS_MAN.map((m) => ({
    man: m,
    ...bonusBreakdown(level.amount, { monthlySalary: m * 10_000 }),
  }));
  const minNet = Math.min(...variants.map((v) => v.netBonus));
  const maxNet = Math.max(...variants.map((v) => v.netBonus));
  // 「手取りで○万円ほしいときの額面」（逆算）
  const grossNeeded = grossForNet(level.amount);
  const { prev, next } = adjacentBonusLevels(level.man);
  const overPensionCap = level.amount > BONUS_PENSION_CAP_YEN;
  const toolHref = `/tools/bonus-take-home?b=${level.amount}&ms=${BONUS_TABLE_MONTHLY_SALARY}`;

  const faqs = [
    {
      question: `ボーナス${level.man}万円の手取りはいくらですか？`,
      answer: `月給${baseMonthlyMan}万円・40歳未満・扶養なしの目安で約${formatManYen(
        r.netBonus,
        1,
      )}（手取り率約${r.netRate.toFixed(
        1,
      )}%）です。社会保険料が約${formatManYen(
        r.socialInsurance,
        1,
      )}、所得税が約${formatManYen(r.incomeTax, 1)}引かれます。`,
    },
    {
      question: `手取りでボーナス${level.man}万円もらうには、額面はいくら必要ですか？`,
      answer: `同じ条件で、額面およそ${formatManYen(
        grossNeeded,
        1,
      )}が必要です。手取りは額面の約8割のため、手取りから額面を逆算するときは0.8前後で割るのが目安です。`,
    },
    {
      question: `ボーナス${level.man}万円の手取りは月給によって変わりますか？`,
      answer: `変わります。ボーナスの所得税は前月の給与の額で税率が決まるため、月給20万〜60万円では手取りが約${formatManYen(
        minNet,
        1,
      )}〜約${formatManYen(maxNet, 1)}の幅になります（下の表を参照）。`,
    },
    {
      question: "40歳以上だと手取りは減りますか？",
      answer: `40歳以上は介護保険料が上乗せされます。ボーナス${level.man}万円では手取りが約${formatManYen(
        over40.netBonus,
        1,
      )}になり、40歳未満より約${yen(
        r.netBonus - over40.netBonus,
      )}少なくなります。`,
    },
    {
      question: "ボーナスから住民税は引かれますか？",
      answer:
        "引かれません。住民税は前年の所得をもとに毎月の給与から天引きされるため、ボーナスから差し引かれるのは社会保険料と所得税だけです。",
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={articleJsonLd({
          headline: `ボーナス${level.man}万円の手取りはいくら？`,
          description: `ボーナス額面${level.man}万円の手取り額と、社会保険料・所得税の内訳、月給や年齢による違い。`,
          url: `${siteConfig.url}/bonus/${amount}`,
          datePublished: PUBLISHED,
          dateModified: MODIFIED,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "ボーナス手取り計算", href: "/tools/bonus-take-home" },
          { name: `ボーナス${level.man}万円`, href: `/bonus/${amount}` },
        ]}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        令和8年度の料率で計算・最終更新：{formatJaDate(PAGE_UPDATED_ISO.bonus)}
      </p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        ボーナス{level.man}万円の手取りはいくら？
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7">
        <strong className="text-foreground">
          ボーナス（額面）{level.man}万円の手取りは約
          {formatManYen(r.netBonus, 1)}（手取り率{r.netRate.toFixed(1)}%）です。
        </strong>{" "}
        社会保険料 約{formatManYen(r.socialInsurance, 1)}と所得税 約
        {formatManYen(r.incomeTax, 1)}
        が差し引かれます（月給{baseMonthlyMan}
        万円・40歳未満・扶養なし・東京都の協会けんぽの概算）。
      </p>

      <div className="mt-6 rounded-md border bg-card p-6 text-center sm:p-8">
        <p className="text-sm text-muted-foreground">
          ボーナスの手取り（目安）
        </p>
        <p className="mt-1 text-4xl font-bold text-primary tabular-nums sm:text-5xl">
          約{formatManYen(r.netBonus, 1)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          額面{level.man}万円から約{formatManYen(r.totalDeduction, 1)}
          が引かれます
        </p>
      </div>

      <h2 className="mt-10 text-lg font-bold">
        ボーナス{level.man}万円から引かれるものの内訳
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <tbody>
            <tr className="border-b">
              <th scope="row" className="px-4 py-3 text-left font-medium">
                額面
              </th>
              <td className="px-4 py-3 text-right tabular-nums">
                {yen(level.amount)}
              </td>
            </tr>
            <tr className="border-b">
              <th
                scope="row"
                className="px-4 py-3 text-left font-medium text-muted-foreground"
              >
                社会保険料（健保・厚年・雇用）
              </th>
              <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                −{yen(r.socialInsurance)}
              </td>
            </tr>
            <tr className="border-b">
              <th
                scope="row"
                className="px-4 py-3 text-left font-medium text-muted-foreground"
              >
                所得税（源泉・概算）
              </th>
              <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                −{yen(r.incomeTax)}
              </td>
            </tr>
            <tr className="bg-muted/40">
              <th scope="row" className="px-4 py-3 text-left font-bold">
                手取り
              </th>
              <td className="px-4 py-3 text-right font-bold tabular-nums">
                約{yen(r.netBonus)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 rounded-md border p-4">
        <BreakdownBar
          formatValue={(v) => formatManYen(v, 1)}
          segments={[
            { label: "手取り", value: r.netBonus, colorClass: "bg-chart-1" },
            {
              label: "社会保険料",
              value: r.socialInsurance,
              colorClass: "bg-chart-2",
            },
            { label: "所得税", value: r.incomeTax, colorClass: "bg-chart-4" },
          ]}
        />
      </div>

      <h2 className="mt-10 text-lg font-bold">
        月給によってボーナス{level.man}万円の手取りはどう変わる？
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        ボーナスの所得税は「前月の給与」の額で税率が決まります。同じ額面でも、月給が高い人ほど手取りは少なくなります（40歳未満・扶養なし）。
      </p>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                月給
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                所得税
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
            {variants.map((v) => (
              <tr key={v.man} className="border-b last:border-b-0">
                <th
                  scope="row"
                  className="px-3 py-2.5 text-left font-medium whitespace-nowrap tabular-nums"
                >
                  {v.man}万円
                </th>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  −{yen(v.incomeTax)}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                  {yen(v.netBonus)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {v.netRate.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">40歳以上の手取り</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            約{formatManYen(over40.netBonus, 1)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            介護保険料の分 約{yen(r.netBonus - over40.netBonus)}少ない
          </p>
        </div>
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">
            手取り{level.man}万円に必要な額面
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            約{formatManYen(grossNeeded, 1)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            月給{baseMonthlyMan}万円・40歳未満の逆算
          </p>
        </div>
        <div className="rounded-md border p-4">
          <p className="text-xs text-muted-foreground">住民税</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">0円</p>
          <p className="mt-1 text-xs text-muted-foreground">
            ボーナスからは引かれない
          </p>
        </div>
      </div>

      {overPensionCap && (
        <div className="mt-4 rounded-md border-l-4 border-primary bg-muted/30 p-4">
          <p className="text-sm font-semibold">
            150万円を超えるボーナスの注意点
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            厚生年金保険料は、1回のボーナスにつき標準賞与額150万円が上限です。額面
            {level.man}
            万円のうち150万円を超える部分には厚生年金保険料がかからないため、社会保険料の割合は下がります。一方で所得税は額面全体にかかります。
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href={toolHref} className={cn(buttonVariants({ size: "lg" }))}>
          月給・年齢・扶養を変えて計算する
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/tools/bonus-take-home#bonus-table"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          ボーナスの手取り早見表を見る
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">
            ボーナス{level.man}万円の手取りの計算方法
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              ボーナスの手取りは、
              <strong className="text-foreground">
                額面から社会保険料と所得税を差し引いた金額
              </strong>
              です。社会保険料は、額面の1,000円未満を切り捨てた「標準賞与額」に、健康保険・厚生年金の料率を掛けて労使で折半します。額面
              {level.man}万円では約{yen(r.socialInsurance)}です。
            </p>
            <p>
              所得税は、社会保険料を引いた後の金額に、前月の給与と扶養人数で決まる税率を掛けて源泉徴収されます。このページでは、ボーナスによって増える年間の所得税額から概算しており、月給
              {baseMonthlyMan}万円では約{yen(r.incomeTax)}です。
            </p>
            <p>
              この結果、手取りは約{yen(r.netBonus)}（手取り率
              {r.netRate.toFixed(1)}
              %）になります。実際の源泉徴収税額は年末調整で精算されるため、年間で見ると税額は調整されます。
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
          aria-label="他の額面のボーナス手取り"
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm"
        >
          {prev ? (
            <Link
              href={`/bonus/${prev.slug}`}
              className="font-medium text-primary hover:underline"
            >
              ← ボーナス{prev.man}万円の手取り
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/tools/bonus-take-home#bonus-table"
            className="text-muted-foreground hover:underline"
          >
            額面別の早見表
          </Link>
          {next ? (
            <Link
              href={`/bonus/${next.slug}`}
              className="font-medium text-primary hover:underline"
            >
              ボーナス{next.man}万円の手取り →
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
            本ページは、協会けんぽ令和8年度・東京都の健康保険料率（子ども・子育て支援金を含む）、厚生年金保険料率18.3%、雇用保険の一般の事業の本人負担率をもとにした概算です。所得税は、賞与によって増える年間所得税額から求めた概算で、源泉徴収税額表による実際の天引き額とは多少異なります。
          </p>
          <p className="mt-1">
            計算根拠：
            <a
              href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2523.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国税庁 No.2523 賞与に対する源泉徴収
            </a>
            ／
            <a
              href="https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/r08/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              協会けんぽ 令和8年度の都道府県別保険料率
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
