import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Gift } from "lucide-react";

import { GuideArticle } from "@/components/guides/GuideArticle";
import { GuideSection } from "@/components/guides/GuideSection";
import { JsonLd } from "@/components/common/JsonLd";
import { getGuideBySlug } from "@/lib/guides";
import { articleJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo/metadata";

const guide = getGuideBySlug("furusato-nouzei")!;

const description =
  "ふるさと納税は、好きな自治体に寄付すると自己負担2,000円で返礼品がもらえ、残りが所得税・住民税から差し引かれる制度です。上限額の決まり方、やり方（ワンストップ特例・確定申告）、注意点をわかりやすく解説します。";

const toc = [
  { id: "shikumi", label: "ふるさと納税の仕組み" },
  { id: "gendo", label: "ふるさと納税の上限額とは？" },
  { id: "yarikata", label: "やり方（4ステップ）" },
  { id: "onestop", label: "ワンストップ特例と確定申告" },
  { id: "chuui", label: "注意点" },
  { id: "keisan", label: "限度額を計算する" },
  { id: "faq", label: "よくあるご質問" },
];

const faqs = [
  {
    question: "「実質2,000円」とはどういう意味ですか？",
    answer:
      "例えば、同じ年に2つの自治体へ各15,000円を寄附すると、合計は30,000円です。上限内で必要な手続きをすれば、税負担が合計28,000円軽くなります。自己負担の2,000円は年間の合計に対してかかります。",
  },
  {
    question: "限度額を超えて寄附するとどうなりますか？",
    answer:
      "住民税の特例控除には上限があるため、自己負担が2,000円を超えます。所得税の寄附金控除や住民税の基本控除が適用される場合があり、超過額のすべてが自己負担になるとは限りません。",
  },
  {
    question: "ワンストップ特例とは何ですか？",
    answer:
      "確定申告をしなくても寄附金控除が受けられる仕組みです。もともと確定申告が不要な給与所得者で、1年間の寄附先が5自治体以内の場合に使えます。各自治体に申請書を提出すると、翌年の住民税から控除されます。",
  },
  {
    question: "確定申告は必要ですか？",
    answer:
      "寄附先が6自治体以上ある場合や、もともと確定申告をする人（医療費控除や事業所得がある人など）は、確定申告でふるさと納税の寄附金控除を申告します。ワンストップ特例を使う場合は確定申告は不要です。",
  },
  {
    question: "いつまでにやればいいですか？",
    answer:
      "その年の控除に反映させるには、1月1日〜12月31日の間に寄附を完了する必要があります。ワンストップ特例を使う場合は、原則として翌年1月10日必着で各自治体に申請書を提出します。",
  },
  {
    question: "共働きの場合、限度額はどうなりますか？",
    answer:
      "限度額は「寄附する本人の年収・家族構成」で決まります。共働きの場合は夫婦それぞれが自分の名義・自分の限度額の範囲で寄附できます。配偶者を扶養に入れているかどうかでも変わるため、シミュレーターで各自の上限を確認するのが確実です。",
  },
];

export const metadata: Metadata = pageMetadata({
  title: "ふるさと納税とは？仕組み・上限額・やり方と注意点をわかりやすく解説",
  ogTitle: guide.title,
  description,
  path: guide.href,
  type: "article",
  publishedTime: guide.publishedISO,
  modifiedTime: guide.updatedISO,
});

const steps = [
  {
    title: "① 限度額を調べる",
    desc: "年収と家族構成から、自己負担2,000円で済む寄附の上限額を確認します。",
  },
  {
    title: "② 寄附する",
    desc: "応援したい自治体に寄附し、返礼品と寄附の証明書（受領証）を受け取ります。",
  },
  {
    title: "③ 控除の手続き",
    desc: "ワンストップ特例の申請、または確定申告で寄附金控除を申告します。",
  },
  {
    title: "④ 税金が軽くなる",
    desc: "翌年度の住民税の決定通知書で寄附金税額控除を確認しましょう。",
  },
];

const oneStopRows = [
  {
    label: "使える人",
    onestop: "確定申告が不要な給与所得者",
    tax: "自営業・医療費控除などで申告する人",
  },
  {
    label: "寄附先の数",
    onestop: "1年間で5自治体まで",
    tax: "6自治体以上でもOK",
  },
  {
    label: "手続き",
    onestop: "各自治体に申請書を提出",
    tax: "確定申告でまとめて申告",
  },
  {
    label: "控除される税金",
    onestop: "翌年度の住民税のみ",
    tax: "寄附した年分の所得税と翌年度の住民税",
  },
];

export default function FurusatoNouzeiGuide() {
  const url = `${siteConfig.url}${guide.href}`;

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          headline: guide.title,
          description,
          url,
          datePublished: guide.publishedISO,
          dateModified: guide.updatedISO,
          citations: guide.sources,
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <GuideArticle guide={guide} toc={toc}>
        <div className="rounded-md border border-primary/30 bg-primary/5 p-5 sm:p-6">
          <p className="text-sm font-bold text-primary">ひとことで言うと</p>
          <p className="mt-2 text-[15px] leading-7 text-muted-foreground">
            ふるさと納税は、自分で選んだ自治体に寄附できる制度です。
            <strong className="font-semibold text-foreground">
              年間の寄附総額が上限内なら、必要な手続きで2,000円を超える部分だけ税負担が軽くなります。
            </strong>
            例えば年間3万円の寄附なら、軽減額は合計2万8,000円です。
          </p>
        </div>

        <GuideSection id="shikumi" title="ふるさと納税の仕組み">
          <p>
            <strong>確定申告をする場合</strong>
            は、寄附した年分の所得税と翌年度の住民税に反映されます。例えば2026年中の寄附なら、2026年分の所得税と2027年度の住民税が対象です。
          </p>
          <p>
            <strong>ワンストップ特例を使う場合</strong>
            は、所得税分もまとめて翌年度の住民税から差し引かれます。所得税の還付はありません。
          </p>
        </GuideSection>

        <GuideSection id="gendo" title="ふるさと納税の上限額とは？">
          <p>
            上限額（限度額）とは、
            <strong>自己負担が2,000円で済む年間の寄附総額の目安</strong>
            です。寄附する本人のその年の所得や扶養、医療費控除などで変わります。
          </p>
          <p>
            例えば上限の目安が5万円で、すでに3万円を寄附していれば、残りの目安は2万円です。共働きの場合は夫婦それぞれで計算します。
          </p>
          <p>
            <Link
              href="/tools/furusato-tax"
              className="font-semibold text-primary underline"
            >
              自分の上限額と残りの寄附額を試算する
            </Link>
            <Link
              href="/tools/furusato-tax#income-table"
              className="mt-3 block text-primary underline"
            >
              年収・家族構成別の早見表を見る
            </Link>
          </p>
        </GuideSection>

        <GuideSection id="yarikata" title="やり方（4ステップ）">
          <div className="grid gap-3 sm:grid-cols-2">
            {steps.map((s) => (
              <div key={s.title} className="rounded-md border p-4">
                <p className="font-semibold text-foreground">{s.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </GuideSection>

        <GuideSection id="onestop" title="ワンストップ特例と確定申告の違い">
          <p>
            控除の手続きには2つの方法があります。ワンストップ特例の申請後に医療費控除などで確定申告をすると、特例は無効になります。申請済みの寄附も含め、その年のすべてのふるさと納税を申告してください。
          </p>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-semibold text-foreground"></th>
                  <th className="p-3 text-left font-semibold text-foreground">
                    ワンストップ特例
                  </th>
                  <th className="p-3 text-left font-semibold text-foreground">
                    確定申告
                  </th>
                </tr>
              </thead>
              <tbody>
                {oneStopRows.map((row, i) => (
                  <tr
                    key={row.label}
                    className={cn(
                      "border-t align-top",
                      i % 2 === 1 && "bg-muted/20",
                    )}
                  >
                    <th className="p-3 text-left font-medium text-foreground">
                      {row.label}
                    </th>
                    <td className="p-3">{row.onestop}</td>
                    <td className="p-3">{row.tax}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GuideSection>

        <GuideSection id="chuui" title="注意点">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>限度額の超過に注意</strong>
              。年間の寄附総額が上限を超えると自己負担が増える
            </li>
            <li>
              寄附はその年の<strong>12月31日まで</strong>
              に完了する
            </li>
            <li>
              ワンストップ特例は原則<strong>翌年1月10日必着</strong>
              で申請書を提出する
            </li>
            <li>寄附は控除を受ける本人の名義で行う</li>
          </ul>
        </GuideSection>

        <GuideSection id="keisan" title="自分の限度額を計算する">
          <p>
            限度額は年収・家族構成で人それぞれ。まずは自分の上限を確認してから寄附するのが確実です。無料・登録不要で試せます。
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/tools/furusato-tax"
              className="group rounded-md border p-4 transition-colors hover:border-primary/50"
            >
              <Gift className="size-5 text-primary" aria-hidden />
              <p className="mt-2 font-semibold text-foreground group-hover:text-primary">
                ふるさと納税の限度額を計算
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                年収と家族構成から自己負担2,000円の上限額を試算
              </p>
            </Link>
            <Link
              href="/tools/salary-take-home"
              className="group rounded-md border p-4 transition-colors hover:border-primary/50"
            >
              <Calculator className="size-5 text-primary" aria-hidden />
              <p className="mt-2 font-semibold text-foreground group-hover:text-primary">
                会社員の手取りを計算
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                年収から手取りと住民税の目安を確認
              </p>
            </Link>
          </div>
        </GuideSection>

        <GuideSection id="faq" title="よくあるご質問">
          <dl className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.question} className="rounded-md border bg-card p-4">
                <dt className="font-semibold text-foreground">
                  {faq.question}
                </dt>
                <dd className="mt-2">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </GuideSection>

        <p className="rounded-md border border-chart-3/40 bg-chart-3/10 p-4 text-sm leading-7 text-muted-foreground">
          ⚠️
          本記事は一般的な情報提供を目的とした解説です。限度額はあくまで目安で、実際の控除額は各人の所得や他の控除により異なります。制度の詳細や最新の条件は、総務省やお住まいの自治体の公式情報をご確認ください。
        </p>
      </GuideArticle>
    </>
  );
}
