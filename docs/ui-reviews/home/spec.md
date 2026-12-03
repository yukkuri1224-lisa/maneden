# PR 2 トップページ 改修仕様

- 作成: 2026-12-03（シニア UI デザイナー A）
- ブランチ: `claude/pr2-home`（最新 main。PR 1 のデザインシステム反映済み）
- 方針: 「明細書のように、数字が主役」（Calm Precision）。作り直しはせず、cycle-0 の指摘を直し、細部をそろえる
- 実装: フロントエンド担当 C。値はこのファイルと `design-system/maneden/MASTER.md` に従う
- 入力: `docs/ui-reviews/home/cycle-0.md`、`docs/ui-reviews/design-system/{spec,cycle-1,cycle-2}.md`、`docs/ui-reviews/rubric.md`、
  `reviews/home/cycle-2/`（PR 1 適用後の撮影。375 / 768 / 1440）

## 0. 範囲

| ファイル                          | 内容                                                              | 理由                                                                                |
| --------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `app/page.tsx`                    | 本 PR の中心。下の 2 章の S-1〜S-14                               | トップページ                                                                        |
| `app/globals.css`                 | `@utility focus-inset` を 1 つ追加（3 章）                        | 親が `overflow-hidden` のリンクでは `focus-ring` の外側の線が切れる（D-1）          |
| `lib/format.ts`                   | `formatCompanyName()` を 1 つ追加（4 章）                         | B-5。表示時だけ正規化する。企業データは変えない                                     |
| `components/common/ToolCard.tsx`  | フォーカス指定の 1 行だけ置き換え（S-9）                          | トップのツール一覧の本体。cycle-2「フォーカスの示し方の統一」で PR 2 に割り当て済み |
| `app/layout.tsx`                  | スキップリンクと `<main id>`（S-14）                              | D-5。全ページ共通の 1 か所にしか置けない。フォーカスするまで見えない                |
| `design-system/maneden/MASTER.md` | 6 章「フォーカス」に `focus-inset` を追記（3 章の文面をそのまま） | ユーティリティを増やしたら MASTER を正にする                                        |
| テスト                            | `tests/companies/format-company-name.test.ts`（4 章）             | 正規化の回帰防止                                                                    |

触らないもの: `lib/calculators/`（呼び出すだけ。S-1）、`lib/companies/`、見出しの文言と階層（h1 1 つ・h2・h3）、`metadata`、JSON-LD 5 種、
すべての `href`、Header / Footer / Container / `components/ui/*`。新しい色トークンは足さない（ダークの追加定義も不要）。

---

## 1. cycle-0 の指摘の現状（PR 1 適用後のコードと cycle-2 の撮影で確認）

| ID  | 現状                                                                                                                                                                                                                                                | 扱い         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| B-1 | 残っている。768 で「上場企業の年収データ」「送信される入力データ」が 2 行になり、「1,555社」「0件」が約 22px 下に出る（768/dark-02）                                                                                                                | S-5          |
| B-2 | 一部残る。auto-phrase で語の途中では折れなくなったが、768 で 3 列約 240px、タイトルが 1 行と 2 行で混在し説明の書き出しがずれる（768/default-03）                                                                                                   | S-6          |
| B-3 | 大部分は PR 1 で解消（FAQ・リード文・原則の本文は 375 で文節改行）。残り 3 か所: ① 375 ヒーロー上の一文が 2 行で罫が 2 行の間に浮く ② 375 ランキングのリード「有／価証券報告書」「その／場で」 ③ 375・768 の CTA 帯「手取り＆／税金シミュレーター」 | S-10〜S-12   |
| B-4 | 残っている（1440/default-04 で社名列が約 750px）                                                                                                                                                                                                    | S-7          |
| B-5 | 残っている（「株式会社　商船三井」「Ａｉロボティクス株式会社」）                                                                                                                                                                                    | S-13 と 4 章 |
| D-1 | 残っている（ガイドのリンクに `focus-visible` 指定なし、親 `ul` が `overflow-hidden`）                                                                                                                                                               | S-8          |
| D-2 | 残っている（企業の行・「自分の年収で計算する」）                                                                                                                                                                                                    | S-8          |
| D-3 | PR 1 で解消（`buttonVariants` に `focus-ring`）。ヒーローの 2 ボタンと MoreLink はそのままでよい                                                                                                                                                    | 対応不要     |
| D-4 | PR 1 で解消（`html` に `scroll-pt-20`）                                                                                                                                                                                                             | 対応不要     |
| D-5 | 残っている                                                                                                                                                                                                                                          | S-14         |
| D-6 | 残っている（`dl > div` の中に `span.ledger-leader`）                                                                                                                                                                                                | S-2          |
| D-7 | PR 1 で解消（button の transition はプロパティ列挙）                                                                                                                                                                                                | 対応不要     |
| D-8 | PR 1 で解消（`:root` light / `.dark` dark）                                                                                                                                                                                                         | 対応不要     |

**新しく見つかったもの（最優先）**: ヒーローの明細の数字が今の計算結果と食い違っている。`app/page.tsx` の `sampleLedger` は
所得税 `−130,700円`・手取り `3,900,552円` の手書きだが、令和8年の税制改正後の計算（`tests/calculators/salary-take-home.test.ts` の
年収500万・単身・40歳未満）は所得税 `91,600円`・手取り `3,939,652円`。トップで「計算結果が誤って見える」ので rubric 上は Critical。S-1 で直す。

---

## 2. 変更一覧（`app/page.tsx`。行番号は現在の main）

### S-1 [Critical] ヒーローの明細を計算関数から作る

- 対象: `sampleLedger`（70-76 行）と手取りの `<dd>`（162-164 行の `3,900,552円`）
- Before: 金額を文字列で手書き。税制改正で計算が変わっても追従せず、今は所得税と手取りが誤り
- After: 既存の計算関数を呼ぶだけにする（計算ロジックは変えない。サーバーコンポーネントなのでビルド時に 1 回計算）

  ```tsx
  import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
  import { formatManYen, formatYen } from "@/lib/format";

  /** ヒーローの明細（会社員の手取り計算ツールと同じ関数で、年収500万円・東京都・独身・39歳以下を計算） */
  const SAMPLE_INCOME = 5_000_000;
  const sample = calculateSalaryTakeHome({
    income: SAMPLE_INCOME,
    isOver40: false,
    hasSpouse: false,
    dependents: 0,
  });
  const sampleLedger = [
    { label: "額面年収", value: formatYen(SAMPLE_INCOME) },
    { label: "社会保険料", value: `−${formatYen(sample.socialInsurance)}` },
    { label: "所得税", value: `−${formatYen(sample.incomeTax)}` },
    { label: "住民税", value: `−${formatYen(sample.residentTax)}` },
  ];
  ```

  手取りの `<dd>` の中身は `{formatYen(sample.netIncome)}`。マイナス記号は今と同じ U+2212「−」を使う（ハイフンにしない）。
  `figcaption` の「例：年収500万円・東京都・独身」は変えない（`prefecture` 省略 = 東京都）。

- 理由: Nielsen heuristic #1 - Visibility of system status（見本の数字がツールの結果と一致していること）。表示値は 3,939,652円 になる

### S-2 [Low] 明細のリーダーを dt の中へ（D-6）

- 対象: 明細の各行 `<div className="ledger-row">`（153-157 行、159-165 行）
- Before: `<dt>…</dt><span className="ledger-leader" aria-hidden /><dd>…</dd>`
- After（通常行）:

  ```tsx
  <div key={row.label} className="ledger-row">
    <dt className="flex flex-1 items-baseline gap-2 text-muted-foreground">
      <span className="shrink-0">{row.label}</span>
      <span className="ledger-leader" aria-hidden />
    </dt>
    <dd className="tabular-nums">{row.value}</dd>
  </div>
  ```

  手取り行は dt を `flex flex-1 items-baseline gap-2 font-medium` にし、同じく `<span className="shrink-0">手取り</span>` + リーダー。
  `ledger-row` / `ledger-leader` のユーティリティ（globals.css）は変えない（ツール画面でも使っているため）。

- 理由: WCAG 2.2 SC 1.3.1 Info and Relationships（`dl` の子は `dt` / `dd` / `div` だけ）。見た目は変わらない

### S-3 [Low] 明細カードの幅と角丸

- 対象: `<figure className="rounded-md border bg-card p-5 sm:p-7">`（142 行）
- Before: lg 未満は 1 列で全幅（768 で 720px）。点線リーダーが 500px 以上伸び、項目と金額が離れる。角丸 `rounded-md` はカード規定と違う
- After: `w-full max-w-xl rounded-xl border bg-card p-5 sm:p-7 lg:max-w-none`
- 理由: Material Design - Responsive layout grid（項目と金額を 1 目で結べる幅 576px に収める）。MASTER 5「カードは `rounded-xl`」

### S-4 [Low] 実績帯の数字を Geist にそろえる

- 対象: 実績帯の `<dd className="mt-1 font-heading text-2xl font-bold tabular-nums">`（197 行）と単位の `<span className="ml-0.5 font-sans text-sm font-medium">`
- Before: すぐ上の明細の金額は Geist、実績帯の数字だけ明朝（Noto Serif JP）
- After: dd を `mt-1 text-2xl font-bold`、単位を `ml-0.5 text-sm font-medium`（`font-heading` と `font-sans` を外す。`tabular-nums` は body で指定済み）
- 理由: MASTER 4「主要な数字は Geist 700」。同じ画面の数字の書体を 1 つにする（Nielsen heuristic #4 - Consistency and standards）

### S-5 [Medium] 実績帯を 768 で 2×2 にする（B-1）

- 対象: `<dl className="grid grid-cols-2 divide-border py-6 sm:grid-cols-4 sm:divide-x">`（182 行）、各項目 `<div className="px-2 py-2 sm:px-6">`（193 行）、`<dt className="text-xs text-muted-foreground sm:text-sm">`（194 行）
- After:
  - dl: `grid grid-cols-2 gap-y-2 divide-border py-6 lg:grid-cols-4 lg:divide-x`
  - 項目: `py-2 lg:px-6 lg:first:pl-0`（左右の `px-2` をやめ、左端を見出しと同じ線にそろえる。仕切りのある lg だけ左右 24px）
  - dt: `text-xs whitespace-nowrap text-muted-foreground sm:text-sm`
- 確認した幅: 375 で 1 列 171px に 12px×10 字 = 120px、768 で 1 列 360px、1024 で 1 列約 240px − 48px に 14px×10 字 = 140px。どれも 1 行に入る
- 理由: Nielsen heuristic #8 - Aesthetic and minimalist design（4 つの数字の高さがそろう）

### S-6 [Medium] ガイドを lg 未満で 1 列に（B-2）

- 対象: `<ul className="mt-10 grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-3">`（252 行）
- After: `mt-10 grid gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-3`
- 理由: Material Design - Responsive layout grid。768 で 1 列 720px になり、タイトルが 1 行、説明の書き出しがそろう。角丸は MASTER 5

### S-7 [Low] 1440 のランキングの幅（B-4）

- 対象: `<ol className="mt-10 border-t">`（283 行）と行の `<Link>` の `sm:grid-cols-[2.5rem_1fr_12rem_auto]`（288 行）
- After: ol は `mt-10 max-w-3xl border-t`、行は `sm:grid-cols-[2.5rem_1fr_10rem_7rem]`（他のクラスはそのまま）
- 確認: 業種は最長「ガラス・土石製品」8 字 × 14px = 112px < 160px。年収「1,856万円」太字 16px は約 80px < 112px
- 理由: Nielsen heuristic #8。社名の列が約 750px から 420px（768 − 40 − 160 − 112 − 間隔 12px × 3）になり、社名から年収まで行を目で追える

### S-8 [Medium] リンクのフォーカス（D-1・D-2）

| 対象                                                                          | Before                                                                                                                                                | After（className に追加・置換）                                                                                                 |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| ガイドの `<Link className="group flex h-full flex-col p-5 sm:p-6">`（257 行） | 指定なし。UA の線が親 `overflow-hidden` で切れる                                                                                                      | `group flex h-full flex-col p-5 focus-inset sm:p-6`（線を内側 2px に描く。3 章）                                                |
| ガイドのタイトル `group-hover:text-primary`（262 行）                         | 色が瞬時に変わる                                                                                                                                      | `transition-colors` を足す（ToolCard と同じ）                                                                                   |
| 企業の行 `<Link className="group grid min-h-11 …">`（288 行）                 | 指定なし                                                                                                                                              | 先頭に `rounded-sm focus-ring` を足す                                                                                           |
| 「自分の年収で計算する」（170 行）                                            | `… text-primary hover:underline`                                                                                                                      | `rounded-sm focus-ring` を足す                                                                                                  |
| CTA 帯の白いボタン（374 行）                                                  | `focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary focus-visible:outline-none` | この 5 つを消し、`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground` に置き換える |

- CTA 帯だけ `focus-ring` を使わない理由: 線の色 `--ring` は藍で、藍の帯の上では見えない。形（outline 2px・隙間 2px）は `focus-ring` と同じにし、色だけ `primary-foreground` にする
- 注意: Tailwind v4 の `outline-none` は `outline-style: none` を立てるので、CTA の指定に `outline-none` を残さない（`outline-2` が実線にならなくなる）
- 理由: Web Interface Guidelines - Interactive elements need visible focus。cycle-2「フォーカスの示し方の統一（box-shadow のリング → outline）」

### S-9 [Medium] ToolCard のフォーカスを `focus-ring` に（共通部品、1 行）

- 対象: `components/common/ToolCard.tsx:68` の `"group rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"`
- After: `"group rounded-sm focus-ring"`
- 影響範囲: `/`、`/tools`、各ツール画面の関連ツール（`RelatedTools`）。フォーカス時だけ見た目が変わり、静止画の視覚回帰には出ない
- 理由: トップの中心の一覧で、S-8 の企業の行と同じ見え方にする（Nielsen heuristic #4）。cycle-2 で PR 2 に割り当て済み

### S-10 [Medium] ヒーロー上の一文の罫を 1 行目にそろえる（B-3 ①）

- 対象: `<p className="flex items-center gap-3 text-sm text-muted-foreground">` と `<span className="h-px w-8 bg-highlight" aria-hidden />`（108-109 行）
- Before: 375 で 2 行に折れると、罫が 2 行の真ん中に浮く（375/default-01）
- After: p は `flex items-start gap-3 text-sm text-muted-foreground`、罫は `mt-[0.8em] h-px w-8 shrink-0 bg-highlight`
  （`text-sm` の行の高さ 1.6em の中央 = 0.8em。1 行のときも位置は変わらない）
- cycle-0 の修正案「`text-xs sm:text-sm` で 1 行に収める」は採らない: MASTER 4 で 12px は注記のみ。auto-phrase 適用後の折れ方は「…ブラウザの／中だけで計算」で文節どおりなので、罫の位置だけ直す
- 理由: Nielsen heuristic #8

### S-11 [Medium] ランキングのリードの語の途中の改行（B-3 ②）

- 対象: `SectionHeading` の `lead` の型（388 行の `lead?: string`）と、企業セクションの `lead`（281 行）
- After: `lead?: React.ReactNode` にし（`import type { ReactNode } from "react"`）、企業セクションは次の JSX を渡す。**文字列は 1 字も変えない**

  ```tsx
  lead={
    <>
      上場企業{companies.length.toLocaleString("ja-JP")}社の平均年収を、
      <span className="whitespace-nowrap">有価証券報告書</span>
      のデータから掲載しています。気になる企業の手取り額も、
      <span className="whitespace-nowrap">その場で</span>計算できます。
    </>
  }
  ```

  JSX の改行で空白が入らないよう、実装時は `{"…"}` で区切るか 1 行に書く（DOM の textContent が今と同一であること）。

- 理由: Nielsen heuristic #8。auto-phrase（BudouX）が直前の「1,555社」で文節を誤り、「有／価証券」で折る

### S-12 [Low] CTA 帯の改行と角丸（B-3 ③）

- 対象: CTA 帯の `<p className="mt-2 opacity-85">`（367-369 行）と `<div className="… rounded-md bg-primary …">`（362 行）
- After:
  - 本文: `登録不要・無料で使えます。<span className="whitespace-nowrap">手取り＆税金シミュレーター</span>から試してみてください。`（文字列は同一）
  - 帯: `rounded-md` → `rounded-xl`（他のクラスはそのまま）
- 確認: 375 の帯の内幅 295px に「手取り＆税金シミュレーターから」16px × 15 字 = 240px が入る
- 理由: Nielsen heuristic #8（ツール名を 1 語として読ませる）。角丸は MASTER 5

### S-13 [Low] ランキングの社名の表記（B-5）と 375 の省略

- 対象: 290-296 行の `<span className="block truncate font-medium group-hover:text-primary">{company.name}</span>`
- After: `<span className="line-clamp-2 font-medium transition-colors group-hover:text-primary">{formatCompanyName(company.name)}</span>`
  - `formatCompanyName` は 4 章。`company.slug` と `href` は変えない
  - `truncate` → `line-clamp-2`: 375 で「マクニカホールディングス…」と社名の後半が消える（375/default-06）。2 行まで出す。行の `min-h-11` と `items-center` はそのまま
- 理由: Nielsen heuristic #4 - Consistency and standards（全角・半角の混在をなくす）、#6 - Recognition rather than recall（社名を最後まで読める）

### S-14 [Low] スキップリンク（D-5、`app/layout.tsx`）

- 対象: `app/layout.tsx` の `<Header />` と `<main className="flex-1">`
- After:

  ```tsx
  <a
    href="#main"
    className="sr-only rounded-lg bg-background px-4 text-sm font-medium focus-ring focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:border focus:border-input"
  >
    本文へスキップ
  </a>
  <Header />
  <main id="main" tabIndex={-1} className="flex-1 outline-hidden">
  ```

  - `z-50` はヘッダー（`z-40`）より上。高さ 44px（MASTER 6 の主要 CTA と同じ）。色はトークンのみ（ダークも自動）
  - `main` の `outline-hidden` はスキップ後にページ全体へ線が出るのを防ぐため（v4 の `outline-none` ではなく `outline-hidden`）

- 理由: Web Interface Guidelines - include skip link for main content（WCAG 2.2 SC 2.4.1）。共通の layout に置く理由は、全ページに 1 つずつ要るため。フォーカスするまで見えないので他ページの静止画は変わらない

---

## 3. `app/globals.css` に足すユーティリティ（S-8 で使う）

`@utility focus-field` の直後に追加する。色は既存の `--ring`（ライト・ダークとも定義済み）なので、トークンの追加はない。

```css
/* 親が overflow-hidden の中のリンク（罫線で区切った格子のセル）: 線をセルの内側に描く */
@utility focus-inset {
  &:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: -2px;
  }
}
```

MASTER.md 6 章「フォーカス」の箇条に、`focus-field` の行の次へそのまま追記する:

```markdown
- `focus-inset`: 親が `overflow-hidden` で外側の線が切れるリンク（ガイドの格子のセルなど）。`outline: 2px solid var(--ring); outline-offset: -2px`
```

あわせて同じ箇条の「2 つのユーティリティだけを使う」を「3 つのユーティリティだけを使う」に直す。
コントラスト（WCAG 2.x の式で計算）: `--ring` 対 `--card` はライト 8.30:1・ダーク 7.64:1、対 `--background` は 7.95:1・8.25:1 で、WCAG 1.4.11 の 3:1 を満たす。CTA 帯の線（`--primary-foreground` 対 `--primary`）は 7.95:1・8.25:1。

## 4. 社名の正規化（B-5）の確認結果

`lib/format.ts` の末尾に追加する（企業データは変えない）。

```ts
/**
 * 企業名の表示用。全角英数字・全角記号・全角スペースを半角にそろえる（NFKC）。
 * 元データ（lib/companies）は有価証券報告書の表記のまま変えない。
 */
export function formatCompanyName(name: string): string {
  return name.normalize("NFKC");
}
```

`lib/companies/companies.json` の表示対象 1,555 社（年収の妥当範囲で絞った後）を `normalize("NFKC")` にかけて確かめた結果:

- 変わるのは 203 社。変わる文字は全角英字（Ａ→A、ｉ→i など）、全角数字（２→2 など）、全角スペース U+3000（60 社）、`＆`→`&`（4 社）、
  `－`→`-`（3 社）、`．`→`.`（2 社）、`（）`→`()`（1 社）だけ
- `㈱`・`Ⅱ`・丸数字・半角カナ・`™` など、NFKC で別の字形に崩れる文字は含まれていない。業種名（`industry`）は 1 件も変わらない
- 正規化後に同じ名前になる社はない（重複 0）
- 公式表記と比べて: 「KDDI株式会社」「株式会社KADOKAWA」「MS&ADインシュアランスグループホールディングス株式会社」「株式会社三井E&S」
  「株式会社J-オイルミルズ」「株式会社jig.jp」「株式会社ispace」「株式会社KOKUSAI ELECTRIC」「AI inside株式会社」など、
  各社が自社サイトで使う半角表記と一致する。崩れる社名は見つからなかった
- 残る差（本 PR では直さない）: 全角スペースは半角スペースになるだけで消えない。「株式会社 商船三井」のように「株式会社」の直後の
  区切り（40 社）は商号には含まれないが、消すかどうかは NFKC の範囲を超えるため companies の PR で決める。
  「ＤｅｌｔａーＦｌｙ」の長音符（U+30FC）や「Ｇ‐７」の U+2010 も NFKC では変わらない（データ側の表記ゆれ）
- トップの上位 6 社で変わるのは 2 社: 「株式会社　商船三井」→「株式会社 商船三井」、「Ａｉロボティクス株式会社」→「Aiロボティクス株式会社」
- `/companies` 以下のページはこの PR では変えない。トップと企業ページで表記が一時的に違うことは「後続 PR に送るもの」に残す

テスト `tests/companies/format-company-name.test.ts`（3 件）:

- `formatCompanyName("Ａｉロボティクス株式会社")` → `"Aiロボティクス株式会社"`
- `formatCompanyName("株式会社三井Ｅ＆Ｓ")` → `"株式会社三井E&S"`
- `formatCompanyName("三井不動産株式会社")` → 変わらない

---

## 5. 実装の順番（コミットを分ける）

1. **S-1・S-2**（明細）: 数字の誤りを最初に直す。`pnpm test` で計算のテストが変わっていないことも確認
2. **3 章**（`focus-inset` と MASTER の追記）→ **S-8・S-9**（フォーカス）
3. **S-5・S-6・S-7・S-3・S-4**（幅と列）
4. **S-10・S-11・S-12**（改行）
5. **4 章・S-13**（社名と 2 行表示）+ テスト
6. **S-14**（layout のスキップリンク）
7. `pnpm typecheck` `pnpm lint` `pnpm format:check` `pnpm test` → `pnpm build` → `UI_TARGET=home UI_CYCLE=1 pnpm ui:capture`

視覚回帰は home の全区画に差分が出る（明細の数字・実績帯・ガイド・ランキング・CTA）。`/tools` と他ページに差分が出たら退行なので差し戻す。
期待画像の更新はユーザーの承認後。

## 6. 受け入れ条件

### 375

- ヒーロー上の一文が 2 行でも、朱の罫が 1 行目の高さにある
- 明細: 所得税 `−91,600円`、手取り `3,939,652円`（手取りツールを開いた初期値の結果と一致）
- 実績帯は 2×2。左の列の文字の左端が見出しの左端と同じ線
- ランキングのリード文に「有／価」「その／場」の折れがない。社名が「…」で切れず 2 行まで出る。「株式会社 商船三井」「Aiロボティクス株式会社」
- CTA 帯で「手取り＆税金シミュレーター」が 1 行の中にある
- 横スクロールなし（ライト・ダーク）

### 768

- 実績帯は 2×2。4 つのラベルが各 1 行、「14種類」「1,555社」「0円」「0件」の数字の上端が行ごとにそろう
- 明細カードの幅が 576px で、左端がリード文と同じ線
- ガイドが 1 列。3 つのタイトルが各 1 行
- CTA 帯の本文で「手取り＆」の後で折れない

### 1440

- 実績帯は 4 列・縦の仕切りあり、1 列目の左端が見出しの左端と同じ線、数字が Geist
- ガイドが 3 列、外枠の角丸が明細カードと同じ（8.4px）
- ランキングの幅が 768px で、社名と業種・年収の間に大きな空白がない
- 明細・ガイド枠・CTA 帯の角丸がそろう

### キーボード（ライト・ダーク。3 幅のどれか 1 つでよい）

- 最初の Tab で左上に「本文へスキップ」（高さ 44px、2px の藍の線）。Enter で本文の先頭へ移り、次の Tab がヒーローの主ボタン
- ガイドのセル: 2px の藍の線がセルの内側に 4 辺とも途切れずに見える
- ツールの行・企業の行・「自分の年収で計算する」: 2px の藍の線が隙間 2px で見える（box-shadow のリングが残っていない）
- CTA 帯の白いボタン: 白（ダークは墨）の 2px の線が隙間 2px で見える
- `rg "ring-ring|ring-primary-foreground|focus-visible:outline-none" app/page.tsx components/common/ToolCard.tsx` が 0 件

### 共通

- `pnpm test:a11y` の違反が基準（`e2e/a11y-baseline.json`）から増えない
- 見出しの文言と順序（h1 1 つ → h2 6 つ → h3）、`metadata`、JSON-LD、リンク先が変わっていない（`git diff` で確認）
- `lib/calculators/`・`lib/companies/` に差分がない

---

## 7. 見送ったもの

| 項目                                                          | 理由                                                                                                      |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| cycle-0 B-3 の「ヒーローの一文を `text-xs sm:text-sm`」       | MASTER 4 で 12px は注記のみ。折れ方は文節どおりになったので、罫の位置だけ直す（S-10）                     |
| 「株式会社」直後の空白の削除、`/companies` 以下の社名の正規化 | NFKC の範囲を超える表記の判断と、別ページの変更。companies の PR に送る                                   |
| 「安心して使える理由」の「01 / 02 / 03」                      | 順序のない 3 項目に番号を振っているが、構成の変更になるため本 PR では触れない。次にトップを触るときの候補 |
| 方針・FAQ の左見出しを `lg:sticky` にする                     | 新しい挙動の追加で、cycle-0 の指摘にない                                                                  |
| 明細の手取りの「円」を小さくする                              | ツール画面の結果表示と書式がずれる。手取りツールの PR（PR 3）で結果の書式と一緒に決める                   |
| CTA 帯の白いボタンのホバー `hover:opacity-90`                 | 文字色ごと薄くなるが、比は 4.5:1 を保つ。部品の見直しは共通部品の PR で                                   |
| `design-system/maneden/pages/home.md`                         | トップ固有の上書き値がない（すべて MASTER の値で書けた）ため作らない                                      |
| Header / Footer / Container / `components/ui/*` の変更        | 指摘がない。共通部品は S-9（1 行）と S-14（layout）だけに留める                                           |

## 8. 後続 PR に送るもの

- companies の PR: `/companies` 以下でも `formatCompanyName` を使う（トップと表記をそろえる）、「株式会社」直後の空白の扱い、CompanyList の入力のフォーカス
- PR 3（手取りツール）: 結果の「円」の大きさをトップの明細と合わせて決める
