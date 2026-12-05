import { Fragment, type ReactNode } from "react";

import { formatManYen, formatYen } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * 額面年収から社会保険料・所得税・住民税が順に差し引かれ、手取りが残るまでを
 * 「明細書の 5 行＋各行の下の細い帯」で示す流れ図。
 * サーバーで描画する（フックなし）。数値はすべて呼び出し側の計算結果をそのまま使い、ここでは再計算しない。
 * 文字は HTML、SVG は帯（長方形）だけ。帯は同じ li の文字と同じ情報なので aria-hidden。
 */

/** 帯の座標系の幅（= 額面年収） */
const VIEW_WIDTH = 1000;
/** 細すぎる帯の最小幅（座標系の単位。375 幅で約 2.5px） */
const MIN_SEGMENT_WIDTH = 8;

function FlowStrip({
  height,
  remaining,
  x,
  width,
  fillClass,
  className,
}: {
  /** 12（額面・手取り）/ 8（控除） */
  height: 12 | 8;
  /** まだ残っているお金の幅（控除の行だけ。描かない行は undefined） */
  remaining?: number;
  /** その行の額の左端 */
  x: number;
  /** その行の額の幅 */
  width: number;
  fillClass: string;
  className?: string;
}) {
  // 0 < 幅 < 最小幅 のときは最小幅にし、右端を固定して左へずらす
  let segX = x;
  let segW = width;
  if (segW > 0 && segW < MIN_SEGMENT_WIDTH) {
    segX = x + width - MIN_SEGMENT_WIDTH;
    segW = MIN_SEGMENT_WIDTH;
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
      preserveAspectRatio="none"
      className={cn("block w-full", height === 12 ? "h-3" : "h-2", className)}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <rect
        x={0}
        y={0}
        width={VIEW_WIDTH}
        height={height}
        className="fill-muted"
      />
      {remaining != null && remaining > 0 && (
        <rect
          x={0}
          y={0}
          width={remaining}
          height={height}
          className="fill-chart-1/20"
        />
      )}
      {segW > 0 && (
        <rect
          x={segX}
          y={0}
          width={segW}
          height={height}
          className={fillClass}
        />
      )}
      {/* 控除の行: 残りの帯との境目に 1px の区切り線（ライトで帯どうしのコントラストが低いため） */}
      {remaining != null && segW > 0 && segX > 0 && (
        <line
          x1={segX}
          y1={0}
          x2={segX}
          y2={height}
          className="stroke-foreground"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

/**
 * 「10,236,804円」をコンマの後ろでだけ折り返せるようにする。
 * 通常の文字サイズでは 1 行のまま。文字を 200% にした 375 幅などで枠に入らないときだけ、
 * 「10,236,」「804円」のように桁区切りで折れ、数字の途中や「円」の前では折れない（横スクロールを出さない）。
 * ゼロ幅スペース（U+200B）は使わない: コピーした数字や検索エンジン・AI が読む本文に見えない文字が混ざるため。
 * 代わりに、二重下線（answer-underline）のコンマの両脇に 1px ほど色の薄い点が出る（wbr で文字の描画が分かれるため）。
 */
function BreakAtCommas({ text }: { text: string }) {
  const parts = text.split(",");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i === parts.length - 1 ? (
        // 最後の桁の組と「円」は離さない
        <span className="whitespace-nowrap">{part}</span>
      ) : (
        part
      )}
      {i < parts.length - 1 && (
        <>
          ,<wbr />
        </>
      )}
    </Fragment>
  ));
}

function FlowRow({
  label,
  pct,
  amount,
  emphasis = false,
  children,
}: {
  label: string;
  pct?: string;
  amount: string;
  /** 額面の行（ラベルと金額を少し強くする） */
  emphasis?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2">
      <span
        className={cn("text-sm text-foreground", emphasis && "font-medium")}
      >
        {label}
        {pct != null && (
          <span className="ml-2 text-muted-foreground">{pct}%</span>
        )}
      </span>
      <span
        className={cn(
          "tabular-nums",
          emphasis ? "text-base font-semibold" : "text-sm",
        )}
      >
        {amount}
      </span>
      {children}
    </li>
  );
}

export function TakeHomeFlow({
  caption,
  gross,
  socialInsurance,
  incomeTax,
  residentTax,
  netIncome,
  netIncomeRate,
  monthlyNet,
  sourcesHref,
  className,
}: {
  caption: string;
  gross: number;
  socialInsurance: number;
  incomeTax: number;
  residentTax: number;
  netIncome: number;
  /** 手取り率（%）。計算結果の値をそのまま表示する */
  netIncomeRate: number;
  /** 月あたりの手取り（賞与込みで12等分） */
  monthlyNet: number;
  /** 出典表へのページ内リンク（例: "#sources"）。省略時は注記にリンクを出さない */
  sourcesHref?: string;
  className?: string;
}) {
  if (gross <= 0) return null;

  const s = VIEW_WIDTH / gross;
  const pct = (v: number) => ((v / gross) * 100).toFixed(1);

  const siW = socialInsurance * s;
  const itW = incomeTax * s;
  const rtW = residentTax * s;
  const afterSi = VIEW_WIDTH - siW;
  const afterIt = afterSi - itW;
  const afterRt = afterIt - rtW;

  return (
    <figure
      className={cn(
        "max-w-2xl rounded-xl border bg-card p-4 sm:p-6",
        className,
      )}
    >
      <figcaption>
        <span className="block text-sm font-medium text-foreground">
          {caption}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          割合は額面年収に対する比率です。薄い藍の帯は、その時点で残っているお金です。
          {sourcesHref != null && (
            <>
              計算に使った料率・税率の
              <a
                href={sourcesHref}
                className="rounded-sm text-primary underline underline-offset-2 focus-ring"
              >
                出典
              </a>
              はページの最後にあります。
            </>
          )}
        </span>
      </figcaption>
      <ol role="list" className="mt-4 flex flex-col gap-3">
        <FlowRow label="額面年収" amount={formatYen(gross)} emphasis>
          <FlowStrip
            className="col-span-2"
            height={12}
            x={0}
            width={VIEW_WIDTH}
            fillClass="fill-chart-5"
          />
        </FlowRow>
        <FlowRow
          label="社会保険料"
          pct={pct(socialInsurance)}
          amount={`−${formatYen(socialInsurance)}`}
        >
          <FlowStrip
            className="col-span-2"
            height={8}
            remaining={afterSi}
            x={afterSi}
            width={siW}
            fillClass="fill-chart-2"
          />
        </FlowRow>
        <FlowRow
          label="所得税"
          pct={pct(incomeTax)}
          amount={`−${formatYen(incomeTax)}`}
        >
          <FlowStrip
            className="col-span-2"
            height={8}
            remaining={afterIt}
            x={afterIt}
            width={itW}
            fillClass="fill-chart-4"
          />
        </FlowRow>
        <FlowRow
          label="住民税"
          pct={pct(residentTax)}
          amount={`−${formatYen(residentTax)}`}
        >
          <FlowStrip
            className="col-span-2"
            height={8}
            remaining={afterRt}
            x={afterRt}
            width={rtW}
            fillClass="fill-chart-3"
          />
        </FlowRow>
        <li className="mt-1 grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2 border-t border-input pt-4">
          <span className="col-span-2 text-base font-bold text-foreground sm:col-span-1">
            手取り
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {netIncomeRate.toFixed(1)}%
            </span>
          </span>
          <span className="answer-underline col-span-2 text-right text-4xl font-bold text-primary tabular-nums decoration-2! sm:col-span-1">
            <BreakAtCommas text={formatYen(netIncome)} />
          </span>
          <FlowStrip
            className="col-span-2"
            height={12}
            x={0}
            width={netIncome * s}
            fillClass="fill-chart-1"
          />
          <span className="col-span-2 text-sm text-muted-foreground">
            月あたり約{formatManYen(monthlyNet, 1)}
            （賞与込みで12等分した目安）
          </span>
        </li>
      </ol>
    </figure>
  );
}
