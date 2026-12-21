import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdSlot } from "@/components/common/AdSlot";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { RelatedTools } from "@/components/common/RelatedTools";
import { ToolHighlights } from "@/components/common/ToolHighlights";
import { ToolMeta } from "@/components/common/ToolMeta";
import { WorkedExamples } from "@/components/common/WorkedExamples";
import { RetirementTaxTool } from "@/components/tools/retirement-tax/RetirementTaxTool";
import { calculateRetirementTax } from "@/lib/calculators/retirement-tax";
import { formatManYen } from "@/lib/format";
import { RETIREMENT_LEVELS } from "@/lib/longtail/amount-levels";
import { faqJsonLd, webApplicationJsonLd } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/site-config";
import { getToolById } from "@/lib/tools-registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { formatJaDate } from "@/lib/seo/page-updates";

const tool = getToolById("retirement-tax")!;

/** 具体例（サーバー側で実際の計算関数から算出した概算） */
const retirementExamples = [
  {
    title: "退職金1,000万円・勤続20年",
    amount: 10_000_000,
    yearsOfService: 20,
    isExecutive: false,
  },
  {
    title: "退職金2,000万円・勤続30年",
    amount: 20_000_000,
    yearsOfService: 30,
    isExecutive: false,
  },
  {
    title: "退職金1,500万円・勤続10年",
    amount: 15_000_000,
    yearsOfService: 10,
    isExecutive: false,
  },
].map((c) => {
  const r = calculateRetirementTax(c);
  const yen = (v: number) => `−${Math.round(v).toLocaleString("ja-JP")}円`;
  return {
    title: c.title,
    note: `退職所得控除 ${formatManYen(r.deduction, 0)}`,
    rows: [
      { label: "退職金", value: formatManYen(c.amount, 0) },
      { label: "所得税", value: yen(r.incomeTax) },
      { label: "住民税", value: yen(r.residentTax) },
      {
        label: "手取り",
        value: `約${formatManYen(r.netAmount, 0)}`,
        strong: true,
      },
    ],
  };
});

const description =
  "退職金の税金は（退職金−退職所得控除）×1/2に所得税・住民税をかけて計算します。控除は勤続20年まで1年40万円、20年超は1年70万円。退職金と勤続年数を入れるだけで税額と手取りがわかります。登録不要・無料。";

const faqs = [
  {
    question: "退職金には税金がかかりますか？",
    answer:
      "退職所得控除を超えた部分にかかります。勤続年数が長いほど控除が大きく、控除の範囲内であれば税金はかかりません。",
  },
  {
    question: "退職所得控除はいくらですか？",
    answer:
      "勤続20年までは1年あたり40万円（最低80万円）、20年を超える部分は1年あたり70万円です。例えば勤続30年なら、800万円＋70万円×10年＝1,500万円になります。",
  },
  {
    question: "なぜ退職金は税負担が軽いのですか？",
    answer:
      "退職金は長年の勤労に対する報償的な性格があるため、退職所得控除を引いたあと、さらに1/2にした「退職所得」に課税されます（勤続5年以下の役員等を除く）。",
  },
  {
    question: "退職金の税金は、いくらからかかりますか（かからない金額）？",
    answer:
      "退職金が退職所得控除の額以下なら、所得税・住民税はかかりません。控除額は勤続20年までが「40万円×勤続年数（最低80万円）」、20年超は「800万円＋70万円×(勤続年数−20年)」です。例えば勤続10年なら400万円、勤続20年なら800万円、勤続30年なら1,500万円までは非課税です。これを超えた部分の1/2に課税されます。",
  },
  {
    question: "「退職所得の受給に関する申告書」を出さないとどうなりますか？",
    answer:
      "この申告書を勤務先に提出していれば、退職所得控除を反映した正しい税額が源泉徴収され、原則として確定申告は不要です。未提出だと退職金の額面に一律20.42%の所得税が源泉徴収されるため、多くの場合は払い過ぎになり、確定申告での還付が必要になります。",
  },
];

export const metadata: Metadata = pageMetadata({
  title:
    "退職金の税金計算シミュレーター｜勤続年数と退職所得控除から手取りを計算",
  ogTitle: tool.title,
  description,
  path: tool.href,
});

export default function RetirementTaxPage() {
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
          退職所得の分離課税による概算です。他の所得との合算や、住民税の細かな調整は反映していません。
        </p>
      </div>

      <div className="mt-8">
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-md bg-muted" />
          }
        >
          <RetirementTaxTool />
        </Suspense>
      </div>

      <ToolHighlights
        items={[
          "退職金の額と勤続年数から、退職所得控除・所得税・住民税を引いた手取り額がわかります。",
          "勤続年数に応じた退職所得控除の額と、課税対象になる「退職所得」を確認できます。",
          "控除の範囲内で税金がかからないか、いくらから課税されるかを試算できます。",
        ]}
      />

      <AdSlot className="mt-10" />

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">退職金の税金の計算方法</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              退職金は給与などとは分けて計算する
              <strong className="text-foreground">分離課税</strong>
              で、税負担が軽くなるよう配慮されています。手順は次のとおりです。
            </p>
            <div>
              <h3 className="font-semibold text-foreground">
                ① 退職所得控除を引く
              </h3>
              <p className="mt-1">
                勤続20年までは1年あたり40万円（最低80万円）、20年超の部分は1年あたり70万円を、退職金から差し引きます。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">② 1/2にする</h3>
              <p className="mt-1">
                控除後の金額をさらに1/2にした額が「退職所得」です。ここに所得税・住民税がかかります（勤続5年以下の役員等などは1/2の対象外）。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                ③ 所得税・住民税を計算
              </h3>
              <p className="mt-1">
                退職所得に、所得税（累進税率＋復興特別所得税）と住民税（約10%）がかかります。控除の範囲内なら税金はかかりません。
              </p>
            </div>
          </div>
        </section>

        <WorkedExamples
          description="退職金額・勤続年数別に、税額と手取りを計算した目安です（「退職所得の受給に関する申告書」を提出した一般従業員の場合）。"
          examples={retirementExamples}
        />

        <section>
          <h2 className="text-xl font-bold">用語集</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="font-semibold">退職所得控除</dt>
              <dd className="text-muted-foreground">
                退職金から差し引ける控除。勤続年数が長いほど大きくなる。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">退職所得</dt>
              <dd className="text-muted-foreground">
                （退職金 − 退職所得控除）× 1/2。この金額に課税される。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">分離課税</dt>
              <dd className="text-muted-foreground">
                他の所得と合算せず、単独で税額を計算する方式。退職所得はこれにあたる。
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

        <nav
          id="amounts"
          aria-label="金額別の退職金の税金と手取り"
          className="scroll-mt-24"
        >
          <h2 className="text-xl font-bold">金額別の退職金の税金と手取り</h2>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm">
            {RETIREMENT_LEVELS.map((l) => (
              <li key={l.slug}>
                <Link
                  href={`/retirement-tax/${l.slug}`}
                  className="inline-flex min-h-11 items-center rounded-md border px-3 hover:bg-muted"
                >
                  退職金{l.man}万円の税金
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <RelatedTools excludeId="retirement-tax" />

        <ToolMeta
          toolId="retirement-tax"
          updated={formatJaDate(tool.updatedISO)}
          taxBasis
          basis="退職所得の分離課税による概算です。同一年に複数の退職金がある場合や、住民税の細かな調整は反映していません。"
        />
      </div>
    </Container>
  );
}
