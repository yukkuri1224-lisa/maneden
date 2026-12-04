"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { SalaryTakeHomeResult } from "@/lib/calculators/salary-take-home";
import { formatPercent, formatYen } from "@/lib/format";

const COLORS = {
  net: "var(--chart-1)",
  social: "var(--chart-2)",
  income: "var(--chart-4)",
  resident: "var(--chart-5)",
};

export default function BreakdownChart({
  result,
  income,
}: {
  result: SalaryTakeHomeResult;
  /** 額面年収。凡例の「額面に占める割合」の表示に使う */
  income: number;
}) {
  const data = [
    { name: "手取り", value: Math.max(0, result.netIncome), color: COLORS.net },
    { name: "社会保険料", value: result.socialInsurance, color: COLORS.social },
    { name: "所得税", value: result.incomeTax, color: COLORS.income },
    { name: "住民税", value: result.residentTax, color: COLORS.resident },
  ].filter((d) => d.value > 0);

  return (
    <div className="grid gap-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:items-center sm:gap-8">
      {/* 同じ数値は凡例と明細にあるので、図は読み上げ・Tab の対象から外す */}
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="58%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
              rootTabIndex={-1}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v) => formatYen(Number(v))}
              contentStyle={{
                borderRadius: "calc(var(--radius) * 0.8)",
                fontSize: 12,
                backgroundColor: "var(--popover)",
                borderColor: "var(--border)",
                color: "var(--popover-foreground)",
              }}
              itemStyle={{ color: "var(--popover-foreground)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-col gap-2 text-sm sm:max-w-xs">
        {data.map((d) => (
          <li
            key={d.name}
            className="flex items-baseline justify-between gap-3"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: d.color }}
                aria-hidden
              />
              {d.name}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {formatPercent((d.value / income) * 100)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
