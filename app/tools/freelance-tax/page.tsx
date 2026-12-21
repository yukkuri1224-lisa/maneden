import type { Metadata } from "next";
import { Suspense } from "react";

import { AdSlot } from "@/components/common/AdSlot";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { RelatedTools } from "@/components/common/RelatedTools";
import { ToolHighlights } from "@/components/common/ToolHighlights";
import { ToolMeta } from "@/components/common/ToolMeta";
import { WorkedExamples } from "@/components/common/WorkedExamples";
import { FreelanceTaxTool } from "@/components/tools/freelance-tax/FreelanceTaxTool";
import { calculateFreelanceTax } from "@/lib/calculators/freelance-tax";
import { formatManYen } from "@/lib/format";
import { faqJsonLd, webApplicationJsonLd } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/site-config";
import { getToolById } from "@/lib/tools-registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { formatJaDate } from "@/lib/seo/page-updates";

const tool = getToolById("freelance-tax")!;

/** 具体例（サーバー側で実際の計算関数から算出した概算） */
const freelanceExamples = (
  [
    {
      title: "売上400万・経費80万",
      revenue: 4_000_000,
      expenses: 800_000,
      invoiceStatus: "exempt",
      note: "免税事業者・青色65万・単身",
    },
    {
      title: "売上700万・経費150万",
      revenue: 7_000_000,
      expenses: 1_500_000,
      invoiceStatus: "exempt",
      note: "免税事業者・青色65万・単身",
    },
    {
      title: "売上1,000万・経費200万",
      revenue: 10_000_000,
      expenses: 2_000_000,
      invoiceStatus: "simplified-2wari",
      note: "課税（2割特例）・青色65万・単身",
    },
  ] as const
).map((c) => {
  const r = calculateFreelanceTax({
    revenue: c.revenue,
    expenses: c.expenses,
    blueReturnDeduction: 650_000,
    dependents: 0,
    hasSpouse: false,
    spouseIncome: 0,
    invoiceStatus: c.invoiceStatus,
    businessCategory: 5,
    isOver40: false,
  });
  return {
    title: c.title,
    note: c.note,
    rows: [
      { label: "売上", value: formatManYen(c.revenue, 0) },
      {
        label: "税・社会保険の合計",
        value: `約${formatManYen(r.totalBurden, 0)}`,
      },
      {
        label: "手取り",
        value: `約${formatManYen(r.netIncome, 0)}`,
        strong: true,
      },
    ],
  };
});

const description =
  "フリーランス・個人事業主・副業の税金を、売上と経費を入れるだけで計算。所得税・住民税・国民健康保険・国民年金・消費税（インボイス）と年間の手取り額がわかります。売上別の計算例つき。登録不要・無料。";

const faqs = [
  {
    question: "インボイス制度の「2割特例」とは何ですか？",
    answer:
      "免税事業者からインボイス発行のために課税事業者になった人が、売上に係る消費税額の2割だけを納付すればよい負担軽減の経過措置です。適用には期限があるため、最新の情報をご確認ください。",
  },
  {
    question: "このシミュレーターの結果は正確ですか？",
    answer:
      "あくまで概算です。税率や控除は年度・自治体によって異なり、特に国民健康保険料は地域差が大きいため、正確な金額は税理士や市区町村の窓口でご確認ください。",
  },
  {
    question: "手取りを増やすにはどうすればよいですか？",
    answer:
      "青色申告特別控除（最大65万円）の活用、経費の適切な計上、扶養・各種所得控除の見直しなどが有効です。条件を変えながら本ツールで比較してみてください。",
  },
  {
    question: "売上がいくらまでなら免税事業者でいられますか？",
    answer:
      "原則として、基準期間（前々年）の課税売上高が1,000万円以下であれば免税事業者になれます。ただしインボイス登録をした場合は売上に関わらず課税事業者になります。",
  },
  {
    question: "フリーランスの税金はいくらから発生しますか？",
    answer:
      "所得税は、所得（売上−経費）から基礎控除などの所得控除を引いた「課税所得」がプラスになると発生します。令和8年分の基礎控除は合計所得489万円以下なら104万円のため、ほかに所得控除がなくても年間所得104万円以下なら所得税はかかりません（住民税の基礎控除は43万円のままで、自治体により概ね45万円前後からかかります）。また事業所得が年20万円を超える副業などは確定申告が必要です。実際の税額は、上のシミュレーターに売上と経費を入れて確認してください。",
  },
];

export const metadata: Metadata = pageMetadata({
  title:
    "フリーランス・副業の税金シミュレーション｜手取り・所得税・住民税・国保を計算",
  ogTitle: tool.title,
  description,
  path: tool.href,
});

export default function FreelanceTaxPage() {
  return (
    <Container className="py-8">
      <JsonLd
        data={webApplicationJsonLd({
          name: tool.title,
          description,
          url: `${siteConfig.url}${tool.href}`,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "ツール一覧", href: "/tools" },
          { name: tool.shortTitle, href: tool.href },
        ]}
      />

      <div className="mt-4">
        <h1 className="text-2xl font-bold sm:text-3xl">{tool.title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{description}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          ※
          本計算結果は概算であり、正確な税額を保証するものではありません。詳細は税理士等の専門家にご相談ください。
        </p>
      </div>

      <div className="mt-8">
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-md bg-muted" />
          }
        >
          <FreelanceTaxTool />
        </Suspense>
      </div>

      <ToolHighlights
        items={[
          "売上と経費から、所得税・住民税・国民健康保険・国民年金・消費税と年間手取り額がわかります。",
          "インボイス登録（課税事業者）による負担の増加額（2割特例・簡易課税・本則課税）を比較できます。",
          "青色申告特別控除や扶養の条件を変えて、手取りの違いを試算できます。",
        ]}
      />

      <AdSlot className="mt-10" />

      {/* SEO ロングフォーム */}
      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">計算方法の解説</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              フリーランス・個人事業主の手取りは、
              <strong className="text-foreground">
                売上から経費・各種控除を差し引いた「事業所得」
              </strong>
              をもとに、所得税・住民税・国民健康保険・国民年金・（課税事業者の場合）消費税を計算して求めます。
            </p>
            <div>
              <h3 className="font-semibold text-foreground">所得税</h3>
              <p className="mt-1">
                課税所得に対して5%〜45%の累進税率（速算表）を適用し、復興特別所得税（所得税額の2.1%）を加算します。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">住民税</h3>
              <p className="mt-1">
                課税所得の約10%（所得割）に、均等割・森林環境税を加えて概算します。自治体により差があります。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                国民健康保険・国民年金
              </h3>
              <p className="mt-1">
                国保は所得割と均等割で構成され、自治体差が大きいため本ツールでは単身世帯の全国平均的なモデルで概算します。国民年金は年額の概算です。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                消費税（インボイス制度）
              </h3>
              <p className="mt-1">
                免税事業者は納付0円です。課税事業者は「2割特例」「簡易課税」「本則課税」により納付額が変わります。本ツールでは免税のままと登録した場合の負担差（インボイス影響額）も表示します。
              </p>
            </div>
          </div>
        </section>

        <WorkedExamples
          description="売上・経費・インボイス区分別に、税・社会保険料を引いた手取りを計算した目安です（青色申告特別控除65万円・単身・国保は全国平均的なモデル）。"
          examples={freelanceExamples}
        />

        <section>
          <h2 className="text-xl font-bold">用語集</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="font-semibold">青色申告特別控除</dt>
              <dd className="text-muted-foreground">
                複式簿記＋電子申告などの要件を満たすと、所得から最大65万円を差し引ける控除。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">事業所得</dt>
              <dd className="text-muted-foreground">
                売上から必要経費と青色申告特別控除を差し引いた、事業のもうけ。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">手取り率</dt>
              <dd className="text-muted-foreground">
                売上に対して手元に残る金額の割合。税・社会保険の負担度合いの目安。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">2割特例</dt>
              <dd className="text-muted-foreground">
                インボイス登録で課税事業者になった人向けの、消費税の負担軽減措置。
              </dd>
            </div>
          </dl>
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

        <RelatedTools excludeId="freelance-tax" />

        <ToolMeta
          updated={formatJaDate(tool.updatedISO)}
          taxBasis
          taxYearNote="business"
          toolId="freelance-tax"
        />
      </div>
    </Container>
  );
}
