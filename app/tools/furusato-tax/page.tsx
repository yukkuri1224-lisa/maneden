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
import { FurusatoTool } from "@/components/tools/furusato-tax/FurusatoTool";
import {
  buildFurusatoTable,
  FURUSATO_TABLE_COLUMNS,
} from "@/lib/calculators/furusato-tax/reference";
import { formatManYen } from "@/lib/format";
import { faqJsonLd, webApplicationJsonLd } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/site-config";
import { getToolById } from "@/lib/tools-registry";
import { pageMetadata } from "@/lib/seo/metadata";
import { formatJaDate } from "@/lib/seo/page-updates";

const tool = getToolById("furusato-tax")!;

const description =
  "年収と家族構成を入れるだけで、自己負担2,000円で済むふるさと納税の上限額（控除上限）を計算。すでに寄付した額を入れると残りの寄付額もわかります。年収300万〜2,000万円・家族構成別の早見表つき。登録不要・無料。";

/** ビルド時に生成する年収別の限度額早見表 */
const furusatoTable = buildFurusatoTable();

const faqs = [
  {
    question: "ふるさと納税の上限額を超えて寄付するとどうなりますか？",
    answer:
      "住民税の特例控除には上限があり、自己負担が2,000円を超えます。所得税の寄付金控除や住民税の基本控除が適用される場合があるため、超過額がそのまま追加負担になるとは限りません。",
  },
  {
    question: "上限額は何で決まりますか？",
    answer:
      "主に住民税の所得割額で決まります。所得割額は収入・家族構成・各種控除によって変わるため、人によって上限は異なります。",
  },
  {
    question: "この計算は正確ですか？",
    answer:
      "あくまで目安です。医療費控除・住宅ローン控除などの他の控除があると上限額は変わります。正確な金額は、寄付先ポータルの詳細シミュレーションやお住まいの自治体でご確認ください。",
  },
  {
    question: "年収別の限度額早見表はありますか？",
    answer:
      "はい。このページ下部に、年収300万〜2,000万円・家族構成別（独身／夫婦／子あり）のふるさと納税 限度額の早見表を掲載しています。社会保険料は年収の約15%で概算した目安です。ご自身の条件に近い目安は、上部のシミュレーターで社会保険料や扶養の条件を入れて計算してください。",
  },
  {
    question: "上限額は「いつの年収」で計算しますか？",
    answer:
      "寄付する年の1〜12月の見込み収入で試算してください。確定申告では寄付した年分の所得税と翌年度の住民税に、ワンストップ特例では翌年度の住民税にまとめて反映されます。",
  },
];

export const metadata: Metadata = pageMetadata({
  title:
    "ふるさと納税の上限額計算シミュレーター｜計算式・年収別早見表・残りの寄付額",
  ogTitle: tool.title,
  description,
  path: tool.href,
});

export default function FurusatoTaxPage() {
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
        <p className="mt-2 text-sm text-muted-foreground">
          寄付する年の見込み額を入力してください。医療費控除などで上限は変わります。
        </p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-primary underline">
          <a href="#income-table">年収・家族構成別の早見表</a>
          <Link href="/guides/furusato-nouzei#gendo">上限額とは？</Link>
          <Link href="/furusato">年収別の詳しい解説</Link>
        </div>
      </div>

      <div id="calculator" className="mt-8 scroll-mt-24">
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-md bg-muted" />
          }
        >
          <FurusatoTool />
        </Suspense>
      </div>

      <ToolHighlights
        items={[
          "年収と家族構成から、自己負担2,000円で済むふるさと納税の控除上限額の目安がわかります。",
          "会社員（給与）だけでなく、個人事業主（事業所得）の上限も計算できます。",
          "年収別・家族構成別の限度額早見表で、おおよその金額をすぐに確認できます。",
        ]}
      />

      <AdSlot className="mt-10" />

      <section id="income-table" className="mt-14 scroll-mt-24">
        <h2 className="text-xl font-bold">ふるさと納税 限度額の年収別早見表</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          給与年収と家族構成から、自己負担2,000円で済むふるさと納税の
          <strong className="text-foreground">控除上限額の目安</strong>
          をまとめた早見表です。まずはこの表でおおよその金額をつかみ、
          <a href="#calculator" className="text-primary underline">
            社会保険料や扶養の条件を入れて試算
          </a>
          してください。
        </p>
        <div
          role="region"
          aria-label="年収別早見表（横にスクロールできます）"
          tabIndex={0}
          className="mt-5 overflow-x-auto rounded-md border"
        >
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/60">
                <th className="sticky left-0 z-10 bg-muted px-3 py-3 text-left font-semibold whitespace-nowrap">
                  給与年収
                </th>
                {FURUSATO_TABLE_COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3 text-right font-semibold whitespace-nowrap"
                  >
                    {col.label}
                    <span className="block text-[11px] font-normal text-muted-foreground">
                      {col.note}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {furusatoTable.map((row, i) => (
                <tr
                  key={row.income}
                  className={i % 2 === 1 ? "bg-muted/30" : undefined}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 px-3 py-2.5 text-left font-semibold whitespace-nowrap tabular-nums ${
                      i % 2 === 1 ? "bg-muted" : "bg-background"
                    }`}
                  >
                    {formatManYen(row.income, 0)}
                  </th>
                  {row.limits.map((limit, j) => (
                    <td
                      key={FURUSATO_TABLE_COLUMNS[j].key}
                      className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                    >
                      {limit.toLocaleString("ja-JP")}円
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          ※
          給与所得者を前提に、社会保険料を年収の約15%で概算した目安です。子は高校生（16〜18歳＝一般の扶養控除の対象）を想定しています。医療費控除・住宅ローン控除など他の控除がある場合や、共働きで配偶者控除を受けない場合などは上限が変わります。大学生（特定扶養）や中学生以下の子は本表と条件が異なります。
        </p>
      </section>

      <div className="mt-14 space-y-12">
        <section>
          <h2 className="text-xl font-bold">ふるさと納税の仕組みと上限額</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              ふるさと納税の上限額は、必要な手続きをしたときに自己負担が年間2,000円で済む寄付総額の目安です。
              <strong className="text-foreground">住民税の所得割額</strong>
              などで決まります。上限を超えると自己負担が増えます。
            </p>
            <p>
              <a
                href="https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1155.htm"
                className="text-primary underline"
              >
                国税庁の解説で控除の内訳を確認する
              </a>
            </p>
            <p>
              本ツールでは「住民税所得割額 × 20% ÷ (90% − 所得税率 × 1.021) +
              2,000円」の式で、自己負担2,000円で済む上限額の目安を算出しています。
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">用語集</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="font-semibold">住民税 所得割</dt>
              <dd className="text-muted-foreground">
                課税所得に応じてかかる住民税（標準10%）。上限額算定の中心となる値。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">給与所得控除</dt>
              <dd className="text-muted-foreground">
                会社員の給与収入から差し引ける控除。年収に応じて金額が決まる。
              </dd>
            </div>
            <div>
              <dt className="font-semibold">実質負担2,000円</dt>
              <dd className="text-muted-foreground">
                上限額の範囲内なら、寄付額のうち自己負担は2,000円だけで済む。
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

        <RelatedTools excludeId="furusato-tax" />

        <ToolMeta
          updated={formatJaDate(tool.updatedISO)}
          taxBasis
          taxYearNote="salary"
          toolId="furusato-tax"
          basis="控除上限額は、住民税（令和9年度分）の所得割をもとに計算しています。所得税の改正は、所得税率（限界税率）を通じて上限額に影響します。"
        />
      </div>
    </Container>
  );
}
