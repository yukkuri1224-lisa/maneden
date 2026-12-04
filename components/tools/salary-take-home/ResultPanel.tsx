"use client";

import { useCountUp } from "@/components/common/useCountUp";
import type { SalaryTakeHomeResult } from "@/lib/calculators/salary-take-home";
import { formatManYen, formatPercent, formatYen } from "@/lib/format";

/**
 * 結果の状態。
 * - empty: 年収 0 円（入力の案内だけ出す）
 * - belowFloor: 社会保険料の下限で手取りが負になる（計算できない理由を出す）
 * - ok: 通常の結果
 */
export type ResultState = "empty" | "belowFloor" | "ok";

/** 差し引く額は「−」（U+2212）を付ける。0 円は符号なし */
const deduction = (v: number) => (v > 0 ? `−${formatYen(v)}` : "0円");

export function ResultPanel({
  result,
  state,
  income,
}: {
  result: SalaryTakeHomeResult;
  state: ResultState;
  income: number;
}) {
  // 負の値から数え始めて「−」が一瞬出ないよう、ok 以外は 0 を目標にする
  const net = useCountUp(state === "ok" ? result.netIncome : 0);

  const rows = [
    { label: "額面年収", value: formatYen(income) },
    { label: "社会保険料", value: deduction(result.socialInsurance) },
    { label: "所得税", value: deduction(result.incomeTax) },
    { label: "住民税", value: deduction(result.residentTax) },
  ];

  return (
    <div className="space-y-6">
      <div
        id="salary-result"
        tabIndex={-1}
        className="rounded-xl border bg-card p-6 sm:p-8"
      >
        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground">
            年間手取り額（概算）
          </p>
          {state === "ok" && (
            <>
              {/* .answer-underline（globals.css）は生成されるユーティリティより後に出力され、
                  同じ詳細度の sm:decoration-2 を打ち消すため、! で 2px を優先させる */}
              <p className="answer-underline mt-2 text-4xl font-bold text-primary sm:text-6xl sm:decoration-2!">
                {Math.round(net).toLocaleString("ja-JP")}
                <span className="text-2xl sm:text-4xl">円</span>
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                手取り率{" "}
                <span className="font-semibold text-foreground">
                  {formatPercent(result.netIncomeRate)}
                </span>{" "}
                ・ 月あたり約{" "}
                <span className="font-semibold text-foreground">
                  {formatManYen(result.netIncome / 12)}
                </span>
              </p>
            </>
          )}
          {state === "empty" && (
            <p className="mt-3 text-base text-muted-foreground">
              年収（額面）を入力すると、ここに手取り額と内訳を表示します。
            </p>
          )}
          {state === "belowFloor" && (
            <>
              <p className="mt-2 text-xl font-bold sm:text-2xl">
                手取りを計算できない年収です
              </p>
              <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
                社会保険料には下限があり、
                <span className="whitespace-nowrap">
                  年収{formatYen(income)}
                </span>
                では社会保険料
                <span className="whitespace-nowrap">
                  （年{formatYen(result.socialInsurance)}）
                </span>
                が年収を上回ります。このツールは、会社の健康保険・厚生年金に加入する会社員を前提にしています。
              </p>
            </>
          )}
        </div>

        {state !== "empty" && (
          <dl className="mx-auto mt-6 flex max-w-xl flex-col gap-3 border-t pt-6 text-sm sm:text-base">
            {rows.map((row) => (
              <div key={row.label} className="ledger-row">
                <dt className="flex flex-1 items-baseline gap-2 text-muted-foreground">
                  <span className="shrink-0">{row.label}</span>
                  <span className="ledger-leader" aria-hidden />
                </dt>
                <dd className="tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {state === "ok" && (
          <p className="mx-auto mt-4 max-w-xl text-xs text-muted-foreground">
            給与所得（給与所得控除後）は{formatYen(result.salaryIncome)}
            です。所得税・住民税は、この金額から各種控除を引いて計算しています。
          </p>
        )}
      </div>
    </div>
  );
}
