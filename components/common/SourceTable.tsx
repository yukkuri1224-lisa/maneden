import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * 計算に使った値ごとに、一次資料・公表機関・適用年度を示す出典表。
 * サーバーで描画する。375 幅では「項目」「出典」の 2 列にし、公表機関と年度は出典の下に出す。
 */
export interface SourceRow {
  /** 計算に使った項目（数値は書かない。値は計算コードとずれるため） */
  item: string;
  /** 資料名。href がないときも書く */
  title?: string;
  /** 一次資料の URL。見つからないものは省略（リンクなし） */
  href?: string;
  /** 公表機関 */
  publisher: string;
  /** 適用年度（年分・年度） */
  period: string;
}

export interface SourceGroup {
  /** 区分（社会保険料 / 所得税 / 住民税 / 税制改正）。流れ図の行と同じ順 */
  label: string;
  rows: SourceRow[];
}

function SourceLink({ row }: { row: SourceRow }) {
  if (!row.href) {
    return (
      <>
        <span className="text-muted-foreground">{row.title ?? "—"}</span>
        <span className="sr-only">（出典リンクなし）</span>
      </>
    );
  }
  // 資料名の最後の 1 文字とアイコンを離さない（アイコンだけが次の行に落ちないように）
  const chars = Array.from(row.title ?? row.href);
  const last = chars.pop() ?? "";
  return (
    <a
      href={row.href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm text-primary underline underline-offset-2 focus-ring"
    >
      {chars.join("")}
      <span className="whitespace-nowrap">
        {last}
        <ExternalLink
          className="ml-0.5 inline size-3.5 align-[-0.125em]"
          aria-hidden="true"
        />
      </span>
      <span className="sr-only">（新しいタブで開きます）</span>
    </a>
  );
}

export function SourceTable({
  groups,
  className,
}: {
  groups: SourceGroup[];
  className?: string;
}) {
  return (
    <table className={cn("w-full border-collapse text-sm", className)}>
      <caption className="pb-2 text-left text-sm font-semibold text-foreground">
        このページの計算に使った値の出典
      </caption>
      <thead>
        <tr className="border-b border-input text-left text-xs text-muted-foreground">
          <th scope="col" className="w-[38%] py-2 pr-3 font-medium sm:w-[26%]">
            項目
          </th>
          <th scope="col" className="py-2 pr-3 font-medium">
            出典
          </th>
          <th
            scope="col"
            className="hidden py-2 pr-3 font-medium sm:table-cell"
          >
            公表機関
          </th>
          <th
            scope="col"
            className="hidden py-2 font-medium whitespace-nowrap sm:table-cell"
          >
            適用年度
          </th>
        </tr>
      </thead>
      {groups.map((g) => (
        <tbody key={g.label}>
          <tr>
            <th
              scope="rowgroup"
              colSpan={4}
              className="pt-4 pb-1 text-left text-xs font-semibold text-foreground"
            >
              {g.label}
            </th>
          </tr>
          {g.rows.map((row) => (
            <tr
              key={row.item}
              className="border-b border-border align-top last:border-b-0"
            >
              <th
                scope="row"
                className="py-2 pr-3 text-left font-normal [overflow-wrap:anywhere] [word-break:auto-phrase] text-foreground"
              >
                {row.item}
              </th>
              <td className="py-2 pr-3 [text-wrap:pretty] [overflow-wrap:anywhere] [word-break:auto-phrase]">
                <SourceLink row={row} />
                <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">
                  {row.publisher}（{row.period}）
                </span>
              </td>
              <td className="hidden py-2 pr-3 [word-break:auto-phrase] text-muted-foreground sm:table-cell">
                {row.publisher}
              </td>
              <td className="hidden py-2 whitespace-nowrap text-muted-foreground sm:table-cell">
                {row.period}
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
