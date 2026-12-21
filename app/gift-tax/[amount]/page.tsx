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
  adjacentGiftLevels,
  getGiftLevel,
  GIFT_LEVELS,
  giftBoth,
  giftSplitTotal,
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
  return GIFT_LEVELS.map((l) => ({ amount: l.slug }));
}

const PUBLISHED = "2026-12-04T00:00:00+09:00";
const MODIFIED = toJstDateTime(PAGE_UPDATED_ISO.amount);
const BASIC = 1_100_000;

const yen = (v: number) => `${Math.round(v).toLocaleString("ja-JP")}円`;
const amt = (v: number) => (v < 10_000 ? yen(v) : formatManYen(v, 1));
const SPLIT_YEARS = [1, 2, 3, 5, 10];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ amount: string }>;
}): Promise<Metadata> {
  const { amount } = await params;
  const level = getGiftLevel(amount);
  if (!level) return {};
  const { special, general } = giftBoth(level.amount);
  const description =
    special.taxAmount === 0
      ? `${level.man}万円の贈与は、年間の基礎控除110万円以内のため贈与税はかかりません（暦年課税）。申告が必要になる金額や、110万円を超えた場合の税額も解説します。`
      : `${level.man}万円を贈与されたときの贈与税は、親・祖父母から18歳以上の子・孫への贈与（特例贈与）で${amt(
          special.taxAmount,
        )}、それ以外（一般贈与）で${amt(
          general.taxAmount,
        )}。税率・計算式と、何年かに分けた場合の税額も比べました。`;
  return pageMetadata({
    // 検索結果で答え（税額）が見えるよう、金額をタイトルに入れる
    title:
      special.taxAmount === 0
        ? `贈与税${level.man}万円はいくら？基礎控除110万円以内なら0円｜申告と計算方法`
        : `贈与税${level.man}万円はいくら？特例${amt(
            special.taxAmount,
          )}・一般${amt(general.taxAmount)}｜計算方法`,
    description,
    path: `/gift-tax/${amount}`,
    type: "article",
    publishedTime: PUBLISHED,
    modifiedTime: MODIFIED,
  });
}

export default async function GiftTaxAmountPage({
  params,
}: {
  params: Promise<{ amount: string }>;
}) {
  const { amount } = await params;
  const level = getGiftLevel(amount);
  if (!level) notFound();

  const { special, general } = giftBoth(level.amount);
  const taxFree = special.taxAmount === 0;
  const splits = SPLIT_YEARS.map((y) => ({
    years: y,
    total: giftSplitTotal(level.amount, y),
  }));
  const yearsToTaxFree = Math.ceil(level.amount / BASIC);
  const { prev, next } = adjacentGiftLevels(level.man);
  const toolHref = `/tools/gift-tax?amt=${level.amount}`;

  const faqs = [
    {
      question: `${level.man}万円の贈与に贈与税はいくらかかりますか？`,
      answer: taxFree
        ? `かかりません。暦年課税では、1人が1年間（1月1日〜12月31日）にもらった合計が基礎控除110万円以下なら贈与税はかからず、申告も不要です。`
        : `親・祖父母から18歳以上の子・孫への贈与（特例贈与）なら${yen(
            special.taxAmount,
          )}、兄弟・配偶者・他人などからの贈与（一般贈与）なら${yen(
            general.taxAmount,
          )}です。どちらも、${level.man}万円から基礎控除110万円を引いた${yen(
            special.taxableAmount,
          )}に税率を掛けて計算します。`,
    },
    {
      question: "贈与税の申告はいつ必要ですか？",
      answer:
        "1年間にもらった合計が110万円を超えた場合、もらった人が翌年2月1日から3月15日までに申告・納税します。110万円以下なら申告は不要です。",
    },
    {
      question: `${level.man}万円を何年かに分けてもらうと税金は減りますか？`,
      answer: taxFree
        ? "110万円以下は1年でもらっても非課税です。"
        : `暦年課税では毎年110万円の基礎控除が使えるため、分けるほど税額は減ります（特例贈与で${
            splits[3].years
          }年に分けると合計${yen(splits[3].total)}、${
            splits[4].years
          }年なら合計${yen(
            splits[4].total,
          )}）。ただし最初から総額を分けて渡す約束がある場合は「定期贈与」として一括で課税されることがあり、亡くなる前の一定期間（最長7年）の贈与は相続税の計算に加算されます。`,
    },
    {
      question: "夫婦や親子間の生活費・教育費にも贈与税はかかりますか？",
      answer:
        "扶養義務者から必要な都度に直接支払われる通常の生活費や教育費には、贈与税はかかりません。まとめて渡されて預金や投資に回したお金は対象になります。",
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={articleJsonLd({
          headline: `贈与税${level.man}万円はいくら？`,
          description: `${level.man}万円の贈与にかかる贈与税（特例贈与・一般贈与）の税額と計算方法。`,
          url: `${siteConfig.url}/gift-tax/${amount}`,
          datePublished: PUBLISHED,
          dateModified: MODIFIED,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "贈与税の計算", href: "/tools/gift-tax" },
          { name: `贈与税${level.man}万円`, href: `/gift-tax/${amount}` },
        ]}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        暦年課税・2026年の税率で計算・最終更新：
        {formatJaDate(PAGE_UPDATED_ISO.amount)}
      </p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        贈与税{level.man}万円はいくら？
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7">
        {taxFree ? (
          <strong className="text-foreground">
            {level.man}
            万円の贈与には、贈与税はかかりません。1年間にもらった合計が基礎控除110万円以下のためです。
          </strong>
        ) : (
          <>
            <strong className="text-foreground">
              {level.man}
              万円の贈与税は、親・祖父母から18歳以上の子・孫への贈与なら
              {yen(special.taxAmount)}、それ以外なら{yen(general.taxAmount)}
              です。
            </strong>{" "}
            {level.man}万円から基礎控除110万円を引いた
            {yen(special.taxableAmount)}に、税率を掛けて計算します（暦年課税）。
          </>
        )}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {[
          {
            label: "特例贈与（父母・祖父母→18歳以上の子・孫）",
            r: special,
          },
          { label: "一般贈与（兄弟・夫婦・他人など）", r: general },
        ].map(({ label, r }) => (
          <div key={label} className="rounded-md border bg-card p-5">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-3xl font-bold text-primary tabular-nums">
              {yen(r.taxAmount)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              手元に残る額 {amt(r.netAmount)}・実効税率{" "}
              {r.effectiveRate.toFixed(1)}%
            </p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-lg font-bold">
        贈与税{level.man}万円の計算の内訳
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                項目
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                特例贈与
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                一般贈与
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["贈与された額", level.amount, level.amount],
              ["基礎控除", -BASIC, -BASIC],
              ["課税価格", special.taxableAmount, general.taxableAmount],
            ].map(([label, a, b]) => (
              <tr key={label as string} className="border-b">
                <th scope="row" className="px-3 py-2.5 text-left font-medium">
                  {label}
                </th>
                <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {(a as number) < 0
                    ? `−${yen(-(a as number))}`
                    : yen(a as number)}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                  {(b as number) < 0
                    ? `−${yen(-(b as number))}`
                    : yen(b as number)}
                </td>
              </tr>
            ))}
            <tr className="border-b">
              <th scope="row" className="px-3 py-2.5 text-left font-medium">
                税率
              </th>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {special.marginalRate}%
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {general.marginalRate}%
              </td>
            </tr>
            <tr className="bg-muted/40">
              <th scope="row" className="px-3 py-2.5 text-left font-bold">
                贈与税額
              </th>
              <td className="px-3 py-2.5 text-right font-bold whitespace-nowrap tabular-nums">
                {yen(special.taxAmount)}
              </td>
              <td className="px-3 py-2.5 text-right font-bold whitespace-nowrap tabular-nums">
                {yen(general.taxAmount)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {!taxFree && (
        <>
          <h2 className="mt-10 text-lg font-bold">
            {level.man}万円を何年かに分けて贈与した場合の税額（特例贈与）
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            暦年課税では毎年110万円の基礎控除が使えます。毎年110万円以下に抑えると、
            {level.man}万円を非課税で渡すにはおよそ{yearsToTaxFree}
            年かかります。
          </p>
          <div className="mt-3 overflow-x-auto rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    分け方
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right font-semibold"
                  >
                    1年あたり
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right font-semibold"
                  >
                    贈与税の合計
                  </th>
                </tr>
              </thead>
              <tbody>
                {splits.map((s) => (
                  <tr key={s.years} className="border-b last:border-b-0">
                    <th
                      scope="row"
                      className="px-3 py-2.5 text-left font-medium"
                    >
                      {s.years === 1 ? "1年で一括" : `${s.years}年に分ける`}
                    </th>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                      {amt(level.amount / s.years)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                      {yen(s.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            ※
            最初から総額を分けて渡す約束がある場合は「定期贈与」として一括で課税されることがあります。また、亡くなる前の一定期間（最長7年）の贈与は相続税の計算に加算されます。
          </p>
        </>
      )}

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href={toolHref} className={cn(buttonVariants({ size: "lg" }))}>
          金額や贈与の種類を変えて計算する
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">贈与税の計算方法</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              贈与税（暦年課税）は、
              <strong className="text-foreground">
                1月1日から12月31日までの1年間にもらった財産の合計から、基礎控除110万円を引いた額
              </strong>
              に税率を掛け、控除額を引いて計算します。もらった人ごとに計算するため、複数の人からもらった場合は合計額で判定します。
            </p>
            <p>
              税率は、父母・祖父母から18歳以上の子・孫への贈与（特例贈与）と、それ以外（一般贈与）で異なり、特例贈与のほうが低く設定されています。
              {!taxFree &&
                `${level.man}万円の場合、課税価格${yen(
                  special.taxableAmount,
                )}に対する税率は、特例贈与が${special.marginalRate}%、一般贈与が${general.marginalRate}%です。`}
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
          aria-label="他の金額の贈与税"
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm"
        >
          {prev ? (
            <Link
              href={`/gift-tax/${prev.slug}`}
              className="font-medium text-primary hover:underline"
            >
              ← 贈与税{prev.man}万円
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/tools/gift-tax#amounts"
            className="text-muted-foreground hover:underline"
          >
            金額別の一覧
          </Link>
          {next ? (
            <Link
              href={`/gift-tax/${next.slug}`}
              className="font-medium text-primary hover:underline"
            >
              贈与税{next.man}万円 →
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
            暦年課税の贈与税の速算表による計算です。相続時精算課税を選んだ場合や、住宅取得等資金・教育資金・結婚子育て資金の非課税特例を使う場合は税額が変わります。
          </p>
          <p className="mt-1">
            計算根拠：
            <a
              href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/zoyo/4408.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国税庁 No.4408 贈与税の計算と税率（暦年課税）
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
