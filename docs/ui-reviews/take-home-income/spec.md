# 年収別の手取りページ（/take-home/[income]）改修仕様

- 作成: 2026-12-04（シニア UI デザイナー A）
- ブランチ: `claude/takehome-diagram`（最新 main。PR 1〜3 のデザインシステム・トップ・手取りツールの改修を反映済み）
- 方針: 「明細書のように、数字が主役」（Calm Precision）。参考サイト（図解財政）から **考え方を 2 つだけ** 取り入れ、見た目はまねない
  1. ページの冒頭で「額面 → 差し引かれるお金 → 手取り」の流れを 1 枚の図で見せる
  2. 計算に使った値ごとに、一次資料・公表機関・適用年度を表で示す
- 実装: フロントエンド担当 C。値はこのファイルと `design-system/maneden/MASTER.md` に従う
- 入力: `app/take-home/[income]/page.tsx`（現状 527 行）、`components/common/BreakdownBar.tsx`、`lib/constants/{tax-years,tool-sources,insurance-rates}.ts`、
  `config/rates/reiwa8.json` の `_meta.sourceUrl`、`docs/ui-reviews/home/spec.md`（書式）、`docs/ui-reviews/tool-salary-take-home/cycle-2.md`（B-15）
- 前の周回の記録: なし（このページは初回）
- 改訂: 2026-12-04（C）。cycle-1 の指摘（B-1〜B-5・D-1〜D-3）と文字 200% の横あふれの修正を反映し、出典表の行・リンク数を実装に合わせた（D-3）

## 0. 範囲

| ファイル                                   | 内容                                                                          | 理由                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `app/take-home/[income]/page.tsx`          | 本 PR の中心。2 章の S-1〜S-7。出典の section に `id="sources"`（B-5）        | 対象ページ（25 本すべて同じテンプレート）                        |
| `components/common/TakeHomeFlow.tsx`（新） | お金の流れ図。サーバーコンポーネント（`"use client"` なし・フックなし）。3 章 | 図の描画をページから切り離し、ページ側は計算結果を渡すだけにする |
| `components/common/SourceTable.tsx`（新）  | 出典表。サーバーコンポーネント。4 章                                          | 同じ形の表を `/furusato/[income]` などへ後で広げられるようにする |
| `e2e/capture-targets.ts`                   | 撮影対象を 3 件追加（6 章。dark も出典表まで撮る）                            | レビューサイクルの撮影に必要。年収の範囲の両端を含める           |

触らないもの:

- `lib/calculators/`（`calculateSalaryTakeHome` を呼ぶだけ）、`lib/companies/`、`lib/constants/`、`config/rates/`
- `lib/longtail/`・`app/take-home/page.tsx`（一覧）・`app/monthly/`（別スレッドが作業中）
- `generateStaticParams`・`generateMetadata`・`dynamicParams`・JSON-LD 2 種（Article・FAQ）・`faqs` の文面・`PUBLISHED` / `MODIFIED`
- h1 と h2・h3 の文言と順序（h1 1 つ → h2「〜の手取りの内訳」→ h3「数字で見る〜」→ h2 × 4）。図と表に見出しは足さない（`figcaption` と `caption` を使う）
- すべての `href`（CTA・前後の年収・一覧・免責事項）。外部リンク 3 本（No.1410 / No.1199 / No.2260）は出典表の中に残す
- `components/common/BreakdownBar.tsx` 本体（`/bonus`・`/monthly`・`/companies/[slug]` で使用中。このページの呼び出しだけ外す）
- `app/globals.css`（新しいトークンもユーティリティも足さない。既存の `chart-1`〜`chart-5`・`muted`・`answer-underline` だけで描く。ダークの追加定義は不要）

---

## 1. 現状と、重複の整理

ファーストビュー以降の並び（現在の main）:

| 順  | 要素（行）                                     | 中身                                               | 扱い                                                           |
| --- | ---------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| 1   | 税制バッジ・h1・リード（168-190）              | 手取り（万円）・月額・手取り率・3 つの控除（万円） | **残す**（文言も変えない。AEO の直接回答）                     |
| 2   | 結論カード（192-202）                          | 手取り（万円）・月額・手取り率                     | **流れ図に置き換える**（S-1）。数字はすべて図の最後の行へ      |
| 3   | h2「手取りの内訳」＋内訳表（204-264）          | 額面・3 つの控除・手取りの円単位                   | **残す**。社会保険料を 3 行に分けて「詳細」の役割にする（S-3） |
| 4   | BreakdownBar（266-290）                        | 4 区分の比率バー＋凡例（万円）                     | **削除**（S-2）。比率は流れ図が示す                            |
| 5   | h3「数字で見る」カード 3 枚・注意点（292-341） | 手取り率の前後比較・限界税率・月額                 | 残す（角丸だけ直す。S-5）                                      |
| 6   | 計算の前提と出典（478-516）                    | 前提の文・TaxYearNote・外部リンク 3 本（文中）     | **出典表に作り直す**（S-6）                                    |

重複の結論: 「手取りの大きな数字」は結論カード・リード・内訳表の 3 か所、「比率」はバーと凡例の 2 か所にあった。
図 1 つに「流れ・比率・答えの数字」をまとめ、内訳表は「円単位の詳細（社会保険料の内訳まで）」、リードは「文章での答え」と役割を分ける。

全 25 本の値（`calculateSalaryTakeHome`、東京都・独身・扶養なし・40 歳未満。2026-12-04 に vitest で算出）:

| 年収    | 社会保険料           | 所得税               | 住民税              | 手取り                    |
| ------- | -------------------- | -------------------- | ------------------- | ------------------------- |
| 300 万  | 457,728円（15.3%）   | **26,600円（0.9%）** | 118,200円（3.9%）   | 2,397,472円（79.9%）      |
| 500 万  | 723,148円（14.5%）   | 91,600円（1.8%）     | 245,600円（4.9%）   | 3,939,652円（78.8%）      |
| 1500 万 | 1,556,796円（10.4%） | 2,095,100円（14.0%） | 1,111,300円（7.4%） | **10,236,804円（68.2%）** |

- 最小の区分は 300 万の所得税 0.9%（図の幅 1000 のうち 9。375 幅で約 3px）。ゼロになる区分は 25 本の中にない
- 最長の数字は 1500 万の手取り「10,236,804円」（11 字）。375 幅の配置はこれで決める（S-1）

---

## 2. 変更一覧（`app/take-home/[income]/page.tsx`。行番号は現在の main）

### S-1 [High] 冒頭にお金の流れ図を置き、結論カードを置き換える

- 対象: 結論カード `<div className="mt-6 rounded-md border bg-card p-6 text-center sm:p-8">`（192-202 行）
- Before: 中央寄せの大きな「約394万円」と月額・手取り率。額面からどう減ったかは、h2 の下の表とバーまでスクロールしないと分からない
- After: 192-202 行をまるごと次に置き換える（リード `<p>` の直後、`mt-6`）

  ```tsx
  <TakeHomeFlow
    caption={`年収${level.man}万円の額面から手取りまで`}
    gross={level.income}
    socialInsurance={r.socialInsurance}
    incomeTax={r.incomeTax}
    residentTax={r.residentTax}
    netIncome={r.netIncome}
    netIncomeRate={r.netIncomeRate}
    monthlyNet={monthly}
    className="mt-6"
  />
  ```

  図の中身は 3 章。数値はすべて `r`（`calculateSalaryTakeHome` の結果）と `level.income` から作り、コンポーネントの中で再計算しない

- 理由: Nielsen heuristic #1 - Visibility of system status（答えと、そこに至る差し引きを同じ画面で見せる）。
  ユーザーが採用した「冒頭で流れを見せる」の実装。結論カードと同じ数字を図の最後の行に持つため、カードは不要になる

### S-2 [Medium] BreakdownBar の呼び出しを削除

- 対象: `<div className="mt-4 rounded-md border p-4"><BreakdownBar … /></div>`（266-290 行）と import（6 行）
- After: 削除。ほかは変えない（`BreakdownBar.tsx` 本体は他ページで使うので残す）
- 理由: 比率は流れ図の帯と割合の数字が示す。同じ情報を色違いで 2 回見せない（Nielsen heuristic #8 - Aesthetic and minimalist design）

### S-3 [Medium] 内訳表に社会保険料の内訳 3 行を足し、詳細の役割にする

- 対象: 内訳表の「社会保険料（健保・厚年・雇用）」の行（219-231 行）の直後
- After: 次の 3 行を足す。既存の 5 行の文言・値は変えない

  | th（`scope="row"`）                    | td                              |
  | -------------------------------------- | ------------------------------- |
  | 健康保険（子ども・子育て支援金を含む） | `−{yen(r.healthInsurance)}`     |
  | 厚生年金                               | `−{yen(r.pensionInsurance)}`    |
  | 雇用保険                               | `−{yen(r.employmentInsurance)}` |
  - th: `py-2 pr-4 pl-8 text-left text-sm font-normal text-muted-foreground`、td: `px-4 py-2 text-right text-sm text-muted-foreground tabular-nums`、tr: `border-b`
  - 3 行の合計は `r.socialInsurance` と 1 円単位で一致する（`calculateSocialInsurance` の `total` = 3 つの和。500 万: 247,968 + 450,180 + 25,000 = 723,148）
  - 「健康保険」に子ども・子育て支援金が含まれる根拠: `lib/calculators/social-insurance.ts` 64 行（料率に `CHILDCARE_SUPPORT_RATE` を加算）
  - 表の外枠 `mt-3 overflow-x-auto rounded-md border`（208 行）→ `mt-3 overflow-x-auto rounded-xl border`

- 理由: 図と表が同じ数字を並べるだけにならないよう、表を「明細書の詳細欄」にする。社会保険料が額面の約 1〜1.5 割を占め、どれが大きいか（厚生年金）が分かる。角丸は MASTER 5
- cycle-1 で足したこと:
  - 手取りの行の金額は `{yen(r.netIncome)}`（「約」を付けない。流れ図と同じ円単位の計算結果のため。続く「（月あたり約…）」の「約」は残す）（B-1）
  - 表の外枠は `mt-3 max-w-2xl overflow-x-auto rounded-xl border`。768 / 1440 で流れ図と右端がそろう（B-2）
  - 社会保険料の見出しとその内訳 3 行の `th`、「（月あたり…）」の span に `[word-break:auto-phrase] [overflow-wrap:anywhere]`。375 で語の途中で折れない（B-3）

### S-4 [Low] 不要になった import と変数

- `BreakdownBar` の import を消す。`TakeHomeFlow`・`SourceTable` を `@/components/common/` から import
- `monthly`・`yen`・`formatManYen` はほかでも使うので残す

### S-5 [Low] 「数字で見る」のカードと注意点の角丸

- 対象: 297・313・322 行の `rounded-md border p-4`、335 行の `rounded-md border-l-4 …`
- After: 3 枚は `rounded-xl border p-4`。注意点の囲みは `rounded-md` のまま（左の 4px 線と角丸がぶつかるため、ここだけ内側の部品扱い）
- 理由: MASTER 5「カードは `rounded-xl`」。流れ図・内訳表・出典表と角をそろえる

### S-6 [High] 「計算の前提と出典」を出典表に作り直す

- 対象: `<section aria-label="計算の前提と出典" …>`（478-516 行）
- Before: 12px の灰色の段落の中に、国税庁のリンク 3 本が「／」区切りで並ぶ。社会保険料（計算の約半分）の出典がない。どの値がどの年度の資料か分からない
- After:

  ```tsx
  <section
    id="sources"
    aria-label="計算の前提と出典"
    className="rounded-xl border bg-card p-4 sm:p-6"
  >
    <p className="text-sm text-muted-foreground">
      {/* 現在の 1 段落目の文面をそのまま */}
    </p>
    <SourceTable className="mt-4" groups={TAKE_HOME_SOURCE_GROUPS} />
    <div className="mt-4 flex flex-col gap-1 text-xs text-muted-foreground">
      <p>
        <TaxYearNote kind="salary" />
      </p>
      <p>
        計算は概算です。詳しくは
        <Link href="/disclaimer" className="rounded-sm underline focus-ring">
          免責事項
        </Link>
        をご確認ください。
      </p>
    </div>
  </section>
  ```

  - `aria-label` の文言は変えない。`id="sources"` は流れ図の注記からのページ内リンクの行き先（B-5。`html` の `scroll-pt-20` で固定ヘッダーに隠れない）。表の行と URL は 4 章。`TAKE_HOME_SOURCE_GROUPS` はページファイルの先頭（`PUBLISHED` の下）に定数で置く
  - 現在の「計算根拠：No.1410／No.1199／No.2260」の段落は消す。3 本の URL は表の行として残る（href は 1 字も変えない）
  - 前提の段落を 12px → 14px（`text-sm`）にする: 前提（東京都・独身・扶養なし・40 歳未満）は注記ではなく計算条件なので、MASTER 4 の「最小 12px は注記のみ」に従い本文の補足サイズにする

- 理由: WCAG 2.2 SC 1.3.1 Info and Relationships（項目と出典・年度の対応を表の構造で示す）。YMYL ページの E-E-A-T（値ごとに一次資料へたどれる）

### S-7 [Low] 図の位置に合わせた余白

- 対象: 内訳の h2 `mt-10 text-lg font-bold`（205 行）
- After: 変えない。結論カード（`mt-6` + 高さ約 150px）が流れ図（`mt-6` + 高さ約 380px）に入れ替わるだけで、h2 との間隔 40px はそのまま
- 理由: 余白の段階（MASTER 5）を崩さない。変更がないことを明記して、C が独自に詰めないようにする

---

## 3. お金の流れ図 `components/common/TakeHomeFlow.tsx`

### 3-1. 構成（明細書の 5 行 + 各行の下に細い帯）

額面の帯を、差し引かれるお金が右端から順に切り取っていき、最後に残った長さが手取りになる「階段状の流れ」。
帯の x 位置は 5 行で共通なので、上から下へ目で追うと、額面の帯が右から削れて手取りの帯になる。
文字はすべて HTML、SVG は帯（長方形）だけを描く（SVG の中に文字を置くと 375 幅で縮んで読めなくなるため）。

```
┌ figure（rounded-xl border bg-card p-4 sm:p-6、max-w-2xl）──────────────┐
│ 年収500万円の額面から手取りまで                     ← figcaption       │
│ 割合は額面年収に対する比率です。薄い藍の帯は、…   ← 12px 注記        │
│ 計算に使った料率・税率の出典はページの最後に…     （「出典」はリンク）│
│                                                                         │
│ 額面年収                                   5,000,000円                  │
│ ████████████████████████████████████████████████████  12px 鼠（chart-5）│
│ 社会保険料 14.5%                            −723,148円                  │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░██████░  8px  朱（chart-2）  │
│ 所得税 1.8%                                  −91,600円                  │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░█▁▁▁▁▁▁▁  8px  青緑（chart-4）│
│ 住民税 4.9%                                 −245,600円                  │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░███▁▁▁▁▁▁▁▁▁▁  8px  黄土（chart-3）  │
│ ─────────────────────────────────────────────  border-t border-input   │
│ 手取り 78.8%                            3,939,652円  ← 36px 藍・朱の二重線 │
│ ███████████████████████████████████████▁▁▁▁▁▁▁▁▁▁  12px 藍（chart-1）    │
│ 月あたり約32.8万円                                                      │
└─────────────────────────────────────────────────────────────────────────┘
  ░ = まだ残っているお金（chart-1 の 20%）  █ = その行で引かれる額  ▁ = 引き終わった部分（muted の地）
  控除の 3 行は ░ と █ の境目に 1px の区切り線（foreground）を引く（3-3）
```

色の対応は今の BreakdownBar と同じ（手取り chart-1 藍・社会保険料 chart-2 朱・所得税 chart-4 青緑・住民税 chart-3 黄土）。
ほかのページの比率バーと色の意味がそろう。新しい色は使わない。

### 3-2. マークアップ

```tsx
<figure
  className={cn("max-w-2xl rounded-xl border bg-card p-4 sm:p-6", className)}
>
  <figcaption>
    <span className="block text-sm font-medium text-foreground">{caption}</span>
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
    {/* 額面・社会保険料・所得税・住民税: FlowRow × 4 */}
    {/* 手取り: NetRow */}
  </ol>
</figure>
```

- 薄い藍の帯の意味は注記に書く（B-4。帯の色を覚えていなくても読める）
- `sourcesHref`（省略可）を渡すと、注記に出典表へのページ内リンクを出す。このページは `sourcesHref="#sources"`（B-5）。省略すると文もリンクも出さない
- `ol` を使う理由: 「額面 → 社会保険料 → 所得税 → 住民税 → 手取り」は計算の順序（社会保険料を引いてから課税所得を出す）。`list-style: none` で Safari が一覧の役割を落とすため `role="list"` を付ける
- `dl` にしない理由: 帯の SVG を `dt` / `dd` の外に置けない（トップの S-2 と同じ問題）。`li` の中なら自由に置ける

**FlowRow（額面と 3 つの控除）**

```tsx
<li className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2">
  <span className={labelClass}>
    {label}
    {pct != null && <span className="ml-2 text-muted-foreground">{pct}%</span>}
  </span>
  <span className={amountClass}>{amount}</span>
  <FlowStrip className="col-span-2" … />
</li>
```

| 行         | `labelClass`                          | `amountClass`                          | 金額の文字                         | 割合                           | 帯の高さ |
| ---------- | ------------------------------------- | -------------------------------------- | ---------------------------------- | ------------------------------ | -------- |
| 額面年収   | `text-sm font-medium text-foreground` | `text-base font-semibold tabular-nums` | `formatYen(gross)`                 | なし（`pct` を渡さない）       | 12px     |
| 社会保険料 | `text-sm text-foreground`             | `text-sm tabular-nums`                 | `−` + `formatYen(socialInsurance)` | `(v / gross * 100).toFixed(1)` | 8px      |
| 所得税     | 同上                                  | 同上                                   | `−` + `formatYen(incomeTax)`       | 同上                           | 8px      |
| 住民税     | 同上                                  | 同上                                   | `−` + `formatYen(residentTax)`     | 同上                           | 8px      |

- マイナス記号は U+2212「−」（内訳表・トップの明細と同じ）
- 割合の小数 1 桁は 4 つを足すと 99.9〜100.1 になることがある。合わせ込まない（各値は正しい丸め。注記の「比率」で足りる）

**NetRow（手取り）**

```tsx
<li className="mt-1 grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2 border-t border-input pt-4">
  <span className="col-span-2 text-base font-bold text-foreground sm:col-span-1">
    手取り
    <span className="ml-2 text-sm font-normal text-muted-foreground">{netIncomeRate.toFixed(1)}%</span>
  </span>
  <span className="answer-underline col-span-2 text-right text-4xl font-bold text-primary tabular-nums decoration-2! sm:col-span-1">
    <BreakAtCommas text={formatYen(netIncome)} />  {/* 「10,<wbr>236,<wbr>804円」 */}
  </span>
  <FlowStrip className="col-span-2" … />
  <span className="col-span-2 text-sm text-muted-foreground">
    月あたり約{formatManYen(monthlyNet, 1)}（賞与込みで12等分した目安）
  </span>
</li>
```

- 375 幅（`sm` 未満）は「手取り 78.8%」の行の下に金額を右寄せで 1 行に置く。sm 以上は同じ行
  - 根拠: 図の内幅は 375 − 32（Container）− 32（p-4）− 2（枠）= 309px。最長「10,236,804円」は 36px の Geist 700 で約 250px（数字 0.6em × 8 + コンマ 2 + 円 1em）。
    ラベル「手取り 78.8%」約 100px と同じ行には入らない
- 金額は `whitespace-nowrap` にしない。桁区切りのコンマの後ろに `<wbr>` を置き、そこでだけ折れるようにする（`BreakAtCommas`）。
  通常の文字サイズでは 3 幅とも 1 行のまま。375 幅でルートの文字サイズを 150〜200% にすると「10,236,」「804円」（200% の 1500 万は 3 行）のように桁区切りで折れ、
  数字の途中や「円」の前では折れない。`whitespace-nowrap` のままだと 200% で 72px になり、図の内幅 245px からはみ出して /take-home/1500 の横スクロールが 30px 増えた（cycle-1 の D の未確認事項）。
  ゼロ幅スペース（U+200B）は使わない（コピーした数字や、検索エンジン・AI が読む本文に見えない文字が混ざるため）。
  既知の副作用: `<wbr>` で文字の描画が分かれるため、二重下線のコンマの両脇に 1px ほど色の薄い点が出る（1x・2x・3x で確認）。U+200B なら出ないが、上の理由で採らない
- 二重下線は `decoration-2!` を最初から全幅で付ける（手取りツール cycle-2 の B-15「375 で 1px のまま朱に見えない」を繰り返さない）
- 「円」は小さくしない（MASTER 4: 48px 未満は同じ大きさ）
- 「約」は付けない。円単位の計算結果であり、概算であることは figcaption の上のリードと出典欄で示している

### 3-3. 帯 `FlowStrip` の描き方（SVG）

```tsx
<svg
  viewBox={`0 0 1000 ${h}`} // h = 12（額面・手取り）/ 8（控除）
  preserveAspectRatio="none"
  className={cn("block w-full", h === 12 ? "h-3" : "h-2", className)}
  aria-hidden="true"
  focusable="false"
  shapeRendering="crispEdges"
>
  {/* 1. 地: 額面の全幅 */}
  <rect x={0} y={0} width={1000} height={h} className="fill-muted" />
  {/* 2. まだ残っているお金（控除の行だけ） */}
  <rect x={0} y={0} width={x} height={h} className="fill-chart-1/20" />
  {/* 3. その行の額 */}
  <rect x={x} y={0} width={w} height={h} className={fillClass} />
  {/* 4. 区切り線（控除の行だけ。幅 > 0 かつ x > 0 のとき） */}
  <line
    x1={x}
    y1={0}
    x2={x}
    y2={h}
    className="stroke-foreground"
    strokeWidth={1}
    vectorEffect="non-scaling-stroke"
  />
</svg>
```

座標（幅 1000 = 額面年収。`s = 1000 / gross`）:

| 行         | 2 の幅（残り）        | 3 の x                | 3 の幅  | `fillClass`    |
| ---------- | --------------------- | --------------------- | ------- | -------------- |
| 額面年収   | 描かない              | 0                     | 1000    | `fill-chart-5` |
| 社会保険料 | `1000 − si·s`         | `1000 − si·s`         | `si·s`  | `fill-chart-2` |
| 所得税     | `1000 − (si+it)·s`    | `1000 − (si+it)·s`    | `it·s`  | `fill-chart-4` |
| 住民税     | `1000 − (si+it+rt)·s` | `1000 − (si+it+rt)·s` | `rt·s`  | `fill-chart-3` |
| 手取り     | 描かない              | 0                     | `net·s` | `fill-chart-1` |

- `net = gross − si − it − rt`（計算関数の定義と同じ）なので、住民税の帯の左端と手取りの帯の右端は同じ x になる
- 小さすぎる帯: `0 < 幅 < 8` のときは幅を 8 にし、**右端を固定**して x を左へずらす（`x = 元の x + 元の幅 − 8`）。375 幅で最低約 2.5px。
  今の 25 本では発動しない（最小 9）が、計算条件の将来の変更に備える。数字の文字は元の値のまま
- 幅 0 の区分: 3 の長方形を描かない（行と「0円」「0.0%」の文字は残す）。`gross <= 0` のときはコンポーネントが `null` を返す（今の 25 本では起きない）
- 区切り線（D-1）: 控除の 3 行は、残りの帯（chart-1/20）とその行の額の境目（3 の左端）に `stroke-foreground` の 1px の縦線を引く。
  ライトでは住民税（chart-3）と残りの帯が 1.73:1 などと近く、境目が見分けにくかったため。`vector-effect: non-scaling-stroke` で `preserveAspectRatio="none"` でも 1px のまま。
  額面・手取りの行には引かない
- 角丸は付けない: `preserveAspectRatio="none"` で `rx` が横に伸びて歪むため。明細書の罫と同じ直角でよい
- 帯は飾りではなく情報だが、同じ情報（金額と割合）が同じ `li` の文字にあるので、SVG は `aria-hidden`。色だけに頼らない（WCAG 1.4.1: 行の位置と文字ラベルで区別できる）
- 動きは付けない（帯が伸びるアニメーションなし）。静的な紙面のまま

### 3-4. テキストでの代替（WCAG 1.1.1）

- 図の内容（5 つの金額・4 つの割合・月額）は、すべて `li` の中の文字としてそのまま読める。スクリーンリーダーは「年収500万円の額面から手取りまで、図、リスト 5 項目、額面年収 5,000,000円、社会保険料 14.5% −723,148円 …」と読む
- そのため sr-only の表は足さない（見える文字と二重に読まれるため）。`figcaption` が図の名前になる
- 帯の SVG は `aria-hidden="true" focusable="false"`。`<title>` は付けない

### 3-5. 色とコントラスト（トークンのみ。ライト / ダークは globals.css の既存の値）

| 組み合わせ                                            | 用途                 | 基準                                                                                                               |
| ----------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `text-foreground` / `text-muted-foreground` on `card` | ラベル・金額・割合   | 4.5:1 以上（MASTER 3 で確認済みの組み合わせ）                                                                      |
| `text-primary` on `card`                              | 手取りの金額 36px    | ライト 8.30:1・ダーク 7.64:1（home spec 3 章の `--ring` と同値）                                                   |
| `highlight` の二重線                                  | 手取りの下線（装飾） | MASTER 3「朱は装飾線に」                                                                                           |
| `border-input` on `card`                              | 手取りの上の合計線   | 3.64 / 3.65:1                                                                                                      |
| 帯（chart-1〜5・muted・chart-1/20）                   | 比率の図             | 文字で同じ情報を示すため 1.4.11 の対象外。ダークでも各色は card と区別できる明度（chart は 0.62〜0.78、card 0.21） |
| 区切り線 `stroke-foreground`                          | 控除の帯の境目       | ライトは濃い藍、ダークは明るい生成りの 1px。残りの帯・各控除の色のどちらとも明度が離れる（D-1。参考扱い）          |

---

## 4. 出典表 `components/common/SourceTable.tsx` と行

### 4-1. 型（コンポーネント側）

```ts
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
```

### 4-2. 表のマークアップ

```tsx
<table className={cn("w-full border-collapse text-sm", className)}>
  <caption className="pb-2 text-left text-sm font-semibold text-foreground">
    このページの計算に使った値の出典
  </caption>
  <thead>
    <tr className="border-b border-input text-left text-xs text-muted-foreground">
      <th scope="col" className="w-[34%] py-2 pr-3 font-medium sm:w-[26%]">
        項目
      </th>
      <th scope="col" className="py-2 pr-3 font-medium">
        出典
      </th>
      <th scope="col" className="hidden py-2 pr-3 font-medium sm:table-cell">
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
          <td className="py-2 pr-3 [overflow-wrap:anywhere] [word-break:auto-phrase]">
            {/* href あり: 外部リンク / なし: 下の「リンクなし」 */}
            <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">
              {row.publisher}（{row.period}）
            </span>
          </td>
          <td className="hidden py-2 pr-3 text-muted-foreground sm:table-cell">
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
```

- 375 幅: 列は「項目」「出典」の 2 つ。公表機関と年度は出典の下に 12px で出す（`sm:hidden`）。4 列のままだと出典の列が約 100px になり、資料名が 5 行以上に折れるため
- sm 以上: 4 列。sm で表示を切り替える 2 か所は `display: none` で、スクリーンリーダーにも二重に読まれない
- `table` の `display` は変えない（`block` にすると Safari が表の役割を落とす）。横スクロールを出さない
- 外部リンク（`href` あり）:

  ```tsx
  <a
    href={row.href}
    target="_blank"
    rel="noopener noreferrer"
    className="rounded-sm text-primary underline underline-offset-2 focus-ring"
  >
    {/* 資料名の最後の 1 文字の手前まで */}
    <span className="whitespace-nowrap">
      {/* 資料名の最後の 1 文字 */}
      <ExternalLink
        className="ml-0.5 inline size-3.5 align-[-0.125em]"
        aria-hidden="true"
      />
    </span>
    <span className="sr-only">（新しいタブで開きます）</span>
  </a>
  ```

  資料名の最後の 1 文字とアイコンを `whitespace-nowrap` の span で包み、アイコンだけが次の行に落ちないようにする（D-2）。文字の分割は `Array.from`（サロゲートペアを割らない）

  `ExternalLink` は lucide（ページで既に `lucide-react` を使用）。表の中の文中リンクなので 2.5.8 の対象外だが、行の高さは 14px × 1.6 + 上下 8px で約 38px ある

- 項目と出典のセルは `[word-break:auto-phrase] [overflow-wrap:anywhere]`（B-3）。375 で文節の切れ目で折れる
- リンクなし（`href` なし）: `<span className="text-muted-foreground">{row.title ?? "—"}</span>` の後に `<span className="sr-only">（出典リンクなし）</span>`。
  部品としては残すが、このページの 14 行はすべてリンクあり（4-3）で、今は使われていない

### 4-3. 行（`TAKE_HOME_SOURCE_GROUPS`）と URL の見つかり具合

14 行・外部リンク 14 本（社会保険料 5・所得税 6・住民税 2・税制改正 1）。すべてリンクあり。
URL は推測で作っていない。9 本はリポジトリ内に既にあるもの（「所在」はその URL が書かれている場所）、5 本はリポジトリ外の一次資料で、cycle-1 の D が出どころを確認したもの（「所在」は「確認済み」）。
初版で「リンクなし」だった 3 行（社会保険料控除・復興特別所得税・住民税）は、住民税を「住民税」「森林環境税」の 2 行に分けたうえで URL が入った。
雇用保険料率は東京労働局のページから厚生労働省本省の PDF に替えた。
年度の文字は定数から作る: `令和${toReiwa(CURRENT_INCOME_TAX_YEAR)}年分`（= 令和8年分）、`令和${toReiwa(CURRENT_RESIDENT_TAX_FISCAL_YEAR)}年度分`（= 令和9年度分）。
`toReiwa` と 2 つの定数は `lib/constants/tax-years.ts` から import する（読むだけ）。社会保険の「令和8年度」は今のページの文面と同じく文字で書く。

**社会保険料**

| 項目                                         | 資料名（title）                             | URL（所在）                                                                                                                    | 公表機関                       | 適用年度          |
| -------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ | ----------------- |
| 健康保険料率（東京都）・子ども・子育て支援金 | 令和8年度 都道府県別 健康保険・介護保険料率 | `https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/r08/index.html`（tool-sources.ts・reiwa8.json） | 全国健康保険協会（協会けんぽ） | 令和8年度         |
| 標準報酬月額の等級表                         | 令和8年度 保険料額表（東京都・PDF）         | `https://www.kyoukaikenpo.or.jp/assets/R8_13tokyo.pdf`（reiwa8.json `standardMonthlyRemuneration._meta`）                      | 全国健康保険協会（協会けんぽ） | 令和8年度         |
| 厚生年金保険料率                             | 厚生年金保険料率                            | `https://www.nenkin.go.jp/service/kounen/hokenryo/ryogaku/20140710.html`（reiwa8.json `pensionInsurance._meta`）               | 日本年金機構                   | 平成29年9月分以降 |
| 厚生年金の標準報酬月額（上限・下限）         | 厚生年金保険料額表                          | `https://www.nenkin.go.jp/service/kounen/hokenryo/ryogaku/ryogakuhyo/index.html`（tool-sources.ts）                            | 日本年金機構                   | 令和8年度         |
| 雇用保険料率（一般の事業・本人負担）         | 令和8年度 雇用保険料率（PDF）               | `https://www.mhlw.go.jp/content/001692566.pdf`（確認済み）                                                                     | 厚生労働省                     | 令和8年度         |

**所得税**

| 項目                             | 資料名（title）                        | URL（所在）                                                                                         | 公表機関 | 適用年度       |
| -------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- | -------- | -------------- |
| 給与所得控除                     | No.1410 給与所得控除                   | `https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm`（**現ページ**・tax-years.ts）    | 国税庁   | 令和8年分      |
| 給与所得控除後の給与等の金額の表 | 令和8年分 年末調整のしかた             | `https://www.nta.go.jp/publication/pamph/gensen/nencho2026/01.htm`（tax-years.ts・tool-sources.ts） | 国税庁   | 令和8年分      |
| 社会保険料控除                   | No.1130 社会保険料控除                 | `https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1130.htm`（確認済み）                      | 国税庁   | 令和8年分      |
| 基礎控除                         | No.1199 基礎控除                       | `https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm`（**現ページ**・tax-years.ts）    | 国税庁   | 令和8年分      |
| 所得税の税率                     | No.2260 所得税の税率                   | `https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm`（**現ページ**・tool-sources.ts） | 国税庁   | 平成27年分以降 |
| 復興特別所得税                   | 個人の方に係る復興特別所得税のあらまし | `https://www.nta.go.jp/publication/pamph/shotoku/fukko_tokubetsu/index.htm`（確認済み）             | 国税庁   | 令和19年分まで |

**住民税**

| 項目                                       | 資料名（title）              | URL（所在）                                                                                         | 公表機関 | 適用年度    |
| ------------------------------------------ | ---------------------------- | --------------------------------------------------------------------------------------------------- | -------- | ----------- |
| 住民税（所得割・均等割・住民税の基礎控除） | 地方税制度｜個人住民税       | `https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/150790_06.html`（確認済み） | 総務省   | 令和9年度分 |
| 森林環境税                                 | 森林環境税及び森林環境譲与税 | `https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/150790_18.html`（確認済み） | 総務省   | 令和9年度分 |

**税制改正**

| 項目                                              | 資料名（title）                      | URL（所在）                                                                                      | 公表機関 | 適用年度  |
| ------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------ | -------- | --------- |
| 基礎控除・給与所得控除の引き上げ（令和8年度改正） | 令和8年度税制改正の大綱の概要（PDF） | `https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/08taikou_gaiyou.pdf`（tax-years.ts） | 財務省   | 令和8年度 |

年度の根拠: 所得税の税率「平成27年分以降」は `tax-tables.ts` の「2015年分以降・据え置き」、復興特別所得税「令和19年分まで」は同ファイルの「2037年まで」、
厚生年金「平成29年9月分以降」は `reiwa8.json` の `pensionInsurance._meta.source`、子ども・子育て支援金は同 `childCareSupport._meta.note`（令和8年4月分〜。行の年度は「令和8年度」で包む）。

### 4-4. 初版で「リンクなし」だった行（解決済み）

初版では社会保険料控除・復興特別所得税・住民税の 3 行に URL がなく、オーケストレーターの確認待ちにしていた。
確認のうえ、4-3 の表のとおり 5 本（No.1130・復興特別所得税のあらまし・総務省 2 本・厚生労働省の雇用保険料率 PDF）を足し、リンクなしの行は 0 になった。
`tool-sources.ts`・`reiwa8.json` の雇用保険料率の URL（東京労働局）は、この PR では変えていない（`lib/`・`config/` は範囲外。9 章）。

---

## 5. 実装の順番（コミットを分ける）

1. **3 章 `TakeHomeFlow.tsx`** を作る（ページはまだ変えない）
2. **S-1・S-2・S-4**: 結論カードと BreakdownBar を流れ図に置き換える。`/take-home/300`・`/500`・`/1500` を 375 で目視
3. **S-3・S-5**: 内訳表の 3 行と角丸
4. **4 章 `SourceTable.tsx` → S-6**: 出典表。4-4 の「リンクなし」3 行は「—」で入れておき、URL が届いたら差し替える
5. **6 章** の撮影対象を `e2e/capture-targets.ts` に追加
6. `pnpm typecheck` `pnpm lint` `pnpm format:check` `pnpm test` → `pnpm build`（25 本が静的に生成されること）→
   `UI_TARGET=take-home-income UI_CYCLE=1 pnpm ui:capture`（`-300`・`-1500` も）

視覚回帰は `take-home-500`（`e2e/pages.ts`）に差分が出る（意図した変更）。ほかのページ、特に BreakdownBar を使う `/bonus`・`/monthly`・`/companies/[slug]` に差分が出たら退行なので差し戻す。期待画像の更新はユーザーの承認後。

## 6. 撮影対象の提案（`e2e/capture-targets.ts` の配列の末尾に追加）

`CaptureState` は同じ path のクエリしか変えられないため、範囲の両端は別の対象にする（型は変えない）。

```ts
{
  // 年収別の手取り（代表 500 万）。流れ図・内訳表・出典表をページの最後まで撮る
  name: "take-home-income",
  path: "/take-home/500",
  // 375 幅で約 9 画面（FAQ と出典表まで）。切れたら増やす
  maxSegments: 10,
  // dark も出典表（ページの最後）まで撮る。帯の区切り線と出典表のリンク色をダークで確かめるため
  states: [{ name: "default" }, { name: "dark", dark: true }],
},
{
  // 範囲の下端: 所得税が 0.9% と最も細い帯になる
  name: "take-home-income-300",
  path: "/take-home/300",
  maxSegments: 2,
  states: [{ name: "default" }],
},
{
  // 範囲の上端: 手取りの数字が最長（10,236,804円）。375 で 1 行に入るか
  name: "take-home-income-1500",
  path: "/take-home/1500",
  maxSegments: 2,
  states: [{ name: "default" }, { name: "dark", dark: true }],
},
```

## 7. 受け入れ条件

### 375

- ファーストビュー（812px）の中に、流れ図の上端・figcaption・「額面年収」の行と帯が入る（リードの文面は変えないため、図の全体は 1 スクロール目に続く）
- 流れ図: 5 行のラベルと金額が各 1 行。金額の右端が 5 行で同じ線。1500 万の「10,236,804円」が 1 行で、枠からはみ出さない
- ルートの文字サイズ 200%: 手取りの金額は桁区切りのコンマの後ろで折れ、図の枠からはみ出さない。/take-home/1500 の scrollWidth が origin/main（507）より増えない
- 控除の 3 行の帯に、残りの帯との境目の 1px の区切り線が見える（ライト・ダーク）
- 帯: 上から下へ、色の付いた部分が右から左へ階段状に並び、住民税の帯の左端と手取りの帯の右端が同じ x
- 300 万の所得税の帯が見える（幅 2px 以上）
- 手取りの金額の下に朱の二重線（2px）
- 出典表: 列は「項目」「出典」の 2 つ。各行の出典の下に「国税庁（令和8年分）」などが 12px で出る。横スクロールなし
- ページ全体で横スクロールなし（ライト・ダーク）

### 768

- 流れ図の幅 672px（`max-w-2xl`）で左端がリードと同じ線。図の全体がファーストビュー（1024px）に入る
- 内訳表も `max-w-2xl` で、図と右端がそろう（1440 も同じ）
- 手取りの行はラベルと金額が同じ行
- 出典表は 4 列。適用年度が折れない

### 1440

- 図の全体と「手取り」の行がファーストビュー（900px）に入る
- 流れ図・内訳表・数字で見る 3 枚・出典表の角丸がそろう（8.4px）
- 出典表の資料名が 1〜2 行に収まる

### ダーク

- 帯の 5 色・残りの薄い藍・地の muted が、カードの上で互いに区別できる
- 手取りの数字は明るい藍、二重線は明るい朱。出典のリンクは `text-primary`
- 合計線（`border-input`）が見える

### キーボード（ライト・ダーク。3 幅のどれか 1 つでよい）

- 流れ図にはフォーカスが止まらない（操作部品がないため。SVG も `focusable="false"`）
- 流れ図の注記の「出典」リンク（ページ内）に止まり、Enter で出典表へ移る。出典表の上端が固定ヘッダーに隠れない
- 出典表の外部リンク 14 本と免責事項のリンクに順に止まり、2px の藍の線が隙間 2px で見える（`focus-ring`）
- 外部リンクはスクリーンリーダーで「（新しいタブで開きます）」と読まれる（リンクなしの行は今はない）
- 外部リンクのアイコンが、資料名の最後の文字から離れて 1 つだけ次の行に落ちない

### 共通

- `pnpm test:a11y` の違反が基準（`e2e/a11y-baseline.json`）から増えない
- `generateStaticParams` の 25 本すべてが `pnpm build` で生成される
- h1・h2・h3 の文言と順序、`metadata`、JSON-LD 2 種、すべての内部 `href`、外部リンク 3 本（No.1410・No.1199・No.2260）の href が変わっていない（`git diff` で確認）。
  足したリンクはページ内の `#sources` 1 本と出典表の外部リンクだけ
- `lib/`・`config/`・`app/globals.css`・`app/take-home/page.tsx`・`app/monthly/` に差分がない
- `rg "BreakdownBar" app/take-home` が 0 件、`rg "BreakdownBar" app` で他の 3 ページは残っている

---

## 8. 見送ったもの

| 項目                                                       | 理由                                                                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Sankey のような曲線の帯                                    | 375 幅で 4 本に分かれると最小 0.9% の帯が線にしかならず、ラベルも置けない。ライブラリも使わない指示                                        |
| 図の中に SVG の文字を置く                                  | 幅に合わせて縮み、375 で 8px 程度になる。文字は HTML に置いた                                                                              |
| sr-only の表                                               | 図の文字そのものが代替になっている。足すと同じ数字が二重に読まれる                                                                         |
| 帯が伸びるアニメーション                                   | 静的な紙面の方針（MASTER 6 のモーションは操作への応答だけ）                                                                                |
| h1 を MASTER の 28→44px にする（今 24→30px）               | 見出しは文言を変えないだけで大きさは変えられるが、年収別ページ 25 本・ふるさと納税の年収別ページと同時に揃えるべきで、本 PR の範囲を超える |
| リード文の短縮（375 で図の全体をファーストビューに入れる） | AEO の直接回答で、文面を変えない制約                                                                                                       |
| 「数字で見る」の月あたりの手取り（流れ図と重複）           | h3 の配下のページ固有データの一部で、カード 3 枚の構成を変えることになる。次にこのページを触るときの候補                                   |
| `design-system/maneden/pages/take-home-income.md`          | MASTER の値だけで書けた。流れ図と出典表は cycle で合格したあと、他ページに広げるときに MASTER 6 へ部品として追記する                       |
| `/furusato/[income]` などへの出典表の展開                  | 別ページ。`SourceTable` を共通部品にしておき、後続 PR で使う                                                                               |

## 9. 後続 PR に送るもの

- 雇用保険料率の出典を、`tool-sources.ts`・`guides.ts`（と `reiwa8.json` の `_meta`）でも厚生労働省本省の資料にそろえる（このページの出典表は本省の PDF に替え済み）
- 合格後、MASTER 6 に「流れ図（階段状の帯）」「出典表」を部品として追記
