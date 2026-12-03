"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";

import { LazyMount } from "@/components/common/LazyMount";
import { ShareBar } from "@/components/common/ShareBar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
import {
  DEFAULT_INPUT,
  decodeInputFromParams,
  encodeInputToParams,
} from "@/lib/calculators/salary-take-home/schema";
import { formatManYen, formatYen } from "@/lib/format";
import { useUrlSyncedInput } from "@/lib/hooks/use-url-synced-input";

import { InputPanel } from "./InputPanel";
import { ResultPanel, type ResultState } from "./ResultPanel";

const BreakdownChart = dynamic(() => import("./BreakdownChart"), {
  ssr: false,
  loading: () => (
    <div className="h-56 w-full animate-pulse rounded-lg bg-muted" />
  ),
});

export function SalaryTakeHomeTool() {
  const {
    input,
    setInput,
    patch: update,
  } = useUrlSyncedInput(decodeInputFromParams, encodeInputToParams);

  const result = useMemo(() => calculateSalaryTakeHome(input), [input]);
  const state: ResultState =
    input.income <= 0 ? "empty" : result.netIncome < 0 ? "belowFloor" : "ok";

  // リセットで入力欄の下書きとエラー表示も捨てる（値が既定値と同じでも消えるように）
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr]">
      <Card className="lg:sticky lg:top-20 lg:self-start">
        <CardHeader>
          <CardTitle className="text-base">条件を入力</CardTitle>
          <CardAction>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInput(DEFAULT_INPUT);
                setResetKey((k) => k + 1);
              }}
            >
              リセット
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <InputPanel
            key={resetKey}
            value={input}
            onChange={update}
            summary={
              <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted px-3 lg:hidden">
                <span className="text-sm text-muted-foreground">
                  年間手取り（概算）
                </span>
                {state === "empty" ? (
                  <span className="text-sm text-muted-foreground">
                    年収を入れると表示
                  </span>
                ) : (
                  <a
                    href="#salary-result"
                    className="rounded-sm text-base font-bold text-primary tabular-nums focus-ring hover:underline"
                  >
                    {state === "ok"
                      ? formatYen(result.netIncome)
                      : "計算できません"}
                    <span className="sr-only">（結果の明細へ移動）</span>
                  </a>
                )}
              </div>
            }
          />
        </CardContent>
      </Card>

      <div className="space-y-6">
        <ResultPanel result={result} state={state} income={input.income} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">年収の内訳</CardTitle>
          </CardHeader>
          <CardContent>
            {state === "ok" && (
              <LazyMount placeholderClassName="h-56 w-full animate-pulse rounded-lg bg-muted">
                <BreakdownChart result={result} income={input.income} />
              </LazyMount>
            )}
            {state === "empty" && (
              <p className="text-sm text-muted-foreground">
                年収（額面）を入力すると、内訳のグラフを表示します。
              </p>
            )}
            {state === "belowFloor" && (
              <p className="text-sm text-muted-foreground">
                手取りがマイナスになるため、グラフは表示しません。
              </p>
            )}
          </CardContent>
        </Card>
        <ShareBar
          shareText={
            state === "ok"
              ? `年収${formatManYen(input.income, 0)}の手取りは${formatManYen(
                  result.netIncome,
                )}（手取り率${result.netIncomeRate.toFixed(1)}%）でした！`
              : undefined
          }
          hashtags={["手取り", "年収", "まねでん"]}
          note="入力内容はURLに保存され、そのまま共有できます。"
        />
      </div>
    </div>
  );
}
