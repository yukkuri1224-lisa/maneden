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
import { Input } from "@/components/ui/input";
import { calculateFurusato } from "@/lib/calculators/furusato-tax";
import {
  DEFAULT_INPUT,
  decodeInputFromParams,
  encodeInputToParams,
} from "@/lib/calculators/furusato-tax/schema";
import { formatYen } from "@/lib/format";
import { useUrlSyncedInput } from "@/lib/hooks/use-url-synced-input";

import { InputPanel } from "./InputPanel";
import { ResultPanel } from "./ResultPanel";

const DonationChart = dynamic(() => import("./DonationChart"), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
  ),
});

export function FurusatoTool() {
  const {
    input,
    setInput,
    patch: update,
  } = useUrlSyncedInput(decodeInputFromParams, encodeInputToParams);

  const [donated, setDonated] = useState("");
  const result = useMemo(() => calculateFurusato(input), [input]);

  const amount = donated.normalize("NFKC").trim();
  const valid = /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)?$/.test(amount);
  const paid = Number(amount.replaceAll(",", ""));
  const remaining = result.donationLimit - paid;
  const invalid = !valid || !Number.isSafeInteger(paid);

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
                setDonated("");
              }}
            >
              リセット
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <InputPanel value={input} onChange={update} />
        </CardContent>
      </Card>

      <div className="space-y-6">
        <ResultPanel result={result} />
        <section className="space-y-3 rounded-md border bg-card p-5">
          <h2 className="font-semibold">あといくら寄付できる？</h2>
          <label htmlFor="donated" className="block text-sm">
            今年すでに寄付した合計額（円・任意）
          </label>
          <Input
            id="donated"
            inputMode="numeric"
            placeholder="例 30,000"
            value={donated}
            onChange={(event) => setDonated(event.target.value)}
            aria-invalid={invalid}
            aria-describedby="remaining"
          />
          <p
            id="remaining"
            role="status"
            className="font-semibold tabular-nums"
          >
            {invalid
              ? "寄付額は0以上の整数で入力してください。"
              : remaining < 0
                ? `上限の目安を${formatYen(-remaining)}超えています`
                : `残りの目安は${formatYen(remaining)}です`}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            上限の目安から寄付済みの合計額を引いています。超過額と追加の自己負担額は異なる場合があります。寄付済みの金額は共有URLに含まれません。
          </p>
        </section>
        {result.donationLimit > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                寄付額と実質自己負担の関係
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LazyMount placeholderClassName="h-64 w-full animate-pulse rounded-lg bg-muted">
                <DonationChart result={result} />
              </LazyMount>
            </CardContent>
          </Card>
        )}
        <ShareBar
          shareText={`上限の目安は${formatYen(result.donationLimit)}です。`}
          hashtags={["ふるさと納税", "まねでん"]}
          note="年収や扶養などの計算条件が共有URLに含まれます。"
        />
      </div>
    </div>
  );
}
