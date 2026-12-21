import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { buttonVariants } from "@/components/ui/button";
import { formatManYen } from "@/lib/format";
import {
  adjacentRetirementLevels,
  getRetirementLevel,
  RETIREMENT_LEVELS,
  retirementByYears,
  taxFreeYears,
} from "@/lib/longtail/amount-levels";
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
  return RETIREMENT_LEVELS.map((l) => ({ amount: l.slug }));
}

const PUBLISHED = "2026-12-04T00:00:00+09:00";
const MODIFIED = toJstDateTime(PAGE_UPDATED_ISO.amount);
/** 見出しの答えに使う代表的な勤続年数（大卒・定年） */
const HEADLINE_YEARS = [38, 20];

const yen = (v: number) => `${Math.round(v).toLocaleString("ja-JP")}円`;
const amt = (v: number) => (v < 10_000 ? yen(v) : formatManYen(v, 1));

function summarize(amount: number) {
  const rows = retirementByYears(amount);
  const at = (y: number) => rows.find((r) => r.years === y)!;
  return { rows, y38: at(HEADLINE_YEARS[0]), y20: at(HEADLINE_YEARS[1]) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ amount: string }>;
}): Promise<Metadata> {
  const { amount } = await params;
  const level = getRetirementLevel(amount);
  if (!level) return {};
  const { y38, y20 } = summarize(level.amount);
  return pageMetadata({
    title: `退職金${level.man}万円の税金は${amt(
      y38.totalTax,
    )}（勤続38年）｜勤続年数別の手取り一覧`,
    description: `退職金${level.man}万円にかかる税金（所得税・住民税）は、勤続38年なら${amt(
      y38.totalTax,
    )}、勤続20年なら${amt(
      y20.totalTax,
    )}。勤続3〜40年の税額と手取り、税金がかからなくなる勤続年数を一覧にしました。`,
    path: `/retirement-tax/${amount}`,
    type: "article",
    publishedTime: PUBLISHED,
    modifiedTime: MODIFIED,
  });
}

export default async function RetirementTaxAmountPage({
  params,
}: {
  params: Promise<{ amount: string }>;
}) {
  const { amount } = await params;
  const level = getRetirementLevel(amount);
  if (!level) notFound();

  const { rows, y38, y20 } = summarize(level.amount);
  const freeAt = taxFreeYears(level.amount);
  const { prev, next } = adjacentRetirementLevels(level.man);
  const toolHref = `/tools/retirement-tax?amt=${level.amount}&yrs=38`;

  const faqs = [
    {
      question: `退職金${level.man}万円の税金はいくらですか？`,
      answer: `勤続年数で大きく変わります。会社員（役員以外）の場合、勤続38年なら所得税と住民税の合計は${yen(
        y38.totalTax,
      )}（手取り${amt(y38.netAmount)}）、勤続20年なら${yen(
        y20.totalTax,
      )}（手取り${amt(y20.netAmount)}）です。`,
    },
    {
      question: `退職金${level.man}万円が非課税になるのは勤続何年からですか？`,
      answer:
        freeAt == null
          ? `勤続50年でも退職所得控除が${level.man}万円に届かないため、税金がかかります。`
          : `勤続${freeAt}年以上なら、退職所得控除が${level.man}万円以上になり、所得税・住民税はかかりません。`,
    },
    {
      question: "退職金の税金は確定申告が必要ですか？",
      answer:
        "勤務先に「退職所得の受給に関する申告書」を出していれば、正しい税額が源泉徴収（住民税は特別徴収）されるため、原則として確定申告は不要です。出していない場合は退職金の20.42%が源泉徴収され、確定申告で精算します。",
    },
    {
      question: "勤続5年以下だと税金が高くなるのはなぜですか？",
      answer:
        "勤続5年以下の場合、退職金から退職所得控除を引いた額のうち300万円を超える部分には「2分の1」の軽減が適用されません（役員等は全額が対象外）。そのため短期間での退職は税負担が重くなります。",
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={articleJsonLd({
          headline: `退職金${level.man}万円の税金と手取りは？`,
          description: `退職金${level.man}万円にかかる所得税・住民税と手取りを勤続年数別に計算。`,
          url: `${siteConfig.url}/retirement-tax/${amount}`,
          datePublished: PUBLISHED,
          dateModified: MODIFIED,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "退職金の税金計算", href: "/tools/retirement-tax" },
          { name: `退職金${level.man}万円`, href: `/retirement-tax/${amount}` },
        ]}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        2026年の税率で計算・最終更新：{formatJaDate(PAGE_UPDATED_ISO.amount)}
      </p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        退職金{level.man}万円の税金と手取りは？
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7">
        <strong className="text-foreground">
          退職金{level.man}万円の税金は、勤続38年なら{yen(y38.totalTax)}
          （手取り{amt(y38.netAmount)}）、勤続20年なら{yen(y20.totalTax)}
          （手取り{amt(y20.netAmount)}）です。
        </strong>{" "}
        {freeAt == null
          ? "勤続年数が長いほど退職所得控除が増え、税金は軽くなります。"
          : `勤続${freeAt}年以上なら税金はかかりません。`}
        （会社員・役員以外・「退職所得の受給に関する申告書」提出済みの場合）
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {[y38, y20].map((r) => (
          <div key={r.years} className="rounded-md border bg-card p-5">
            <p className="text-xs text-muted-foreground">勤続{r.years}年</p>
            <p className="mt-1 text-3xl font-bold text-primary tabular-nums">
              手取り {amt(r.netAmount)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              税金 {yen(r.totalTax)}（所得税 {yen(r.incomeTax)}・住民税{" "}
              {yen(r.residentTax)}）
            </p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-lg font-bold">
        勤続年数別：退職金{level.man}万円の税金と手取り
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th
                scope="col"
                className="px-3 py-2.5 font-semibold whitespace-nowrap"
              >
                勤続年数
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold whitespace-nowrap"
              >
                退職所得控除
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold whitespace-nowrap"
              >
                課税退職所得
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold whitespace-nowrap"
              >
                税金（合計）
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold whitespace-nowrap"
              >
                手取り
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.years} className="border-b last:border-b-0">
                <th
                  scope="row"
                  className="px-3 py-2.5 text-left font-medium whitespace-nowrap"
                >
                  {r.years}年
                </th>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {amt(r.deduction)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {amt(r.taxableIncome)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {yen(r.totalTax)}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                  {amt(r.netAmount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        ※
        勤続3年・5年は、退職所得控除後の額のうち300万円を超える部分に2分の1の軽減がない「短期退職手当等」として計算しています。
      </p>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href={toolHref} className={cn(buttonVariants({ size: "lg" }))}>
          勤続年数や役員かどうかを変えて計算する
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">退職金の税金の計算方法</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              退職金は給与とは別に課税され（分離課税）、
              <strong className="text-foreground">
                （退職金 − 退職所得控除）× 1/2
              </strong>
              が課税対象の退職所得になります。退職所得控除は、勤続20年までは1年につき40万円（最低80万円）、20年を超える部分は1年につき70万円です。
            </p>
            <p>
              退職所得には所得税（復興特別所得税を含む）と住民税（10%）がかかります。退職金
              {level.man}万円・勤続38年なら、退職所得控除は{amt(y38.deduction)}
              、課税退職所得は{amt(y38.taxableIncome)}で、税金は合計
              {yen(y38.totalTax)}です。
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
          aria-label="他の金額の退職金"
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm"
        >
          {prev ? (
            <Link
              href={`/retirement-tax/${prev.slug}`}
              className="font-medium text-primary hover:underline"
            >
              ← 退職金{prev.man}万円
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/tools/retirement-tax#amounts"
            className="text-muted-foreground hover:underline"
          >
            金額別の一覧
          </Link>
          {next ? (
            <Link
              href={`/retirement-tax/${next.slug}`}
              className="font-medium text-primary hover:underline"
            >
              退職金{next.man}万円 →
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
            会社員（役員以外）が一般の退職手当等を受け取り、「退職所得の受給に関する申告書」を提出した場合の概算です。同じ年に複数の退職金を受け取った場合や、前年以前の一定期間内に他の退職金や確定拠出年金の一時金を受け取っている場合は、控除額の計算が変わります。
          </p>
          <p className="mt-1">
            計算根拠：
            <a
              href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1420.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国税庁 No.1420 退職手当等を受けたとき（退職所得）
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
