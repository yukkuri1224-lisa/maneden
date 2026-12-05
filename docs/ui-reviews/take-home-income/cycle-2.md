# take-home-income レビュー記録 cycle-2

- 日付: 2026-12-04
- 対象コミット: 6a47291（ブランチ claude/takehome-diagram）
- 撮影: reviews/take-home-income/cycle-2/（dark は出典表まで）、reviews/take-home-income-300/cycle-2/、reviews/take-home-income-1500/cycle-2/

## 判定: 不合格（B の PR 範囲の採点 7/10。Medium 1 件）

| 条件                     | 結果                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| Critical / High          | 0 件 / 0 件                                                                                     |
| 採点（B）                | PR 範囲 7/10（3/4、Medium 1・Low 2）／画面全体（参考）6/10                                      |
| レイアウト崩れ           | なし。375 幅・文字 200% の scrollWidth は origin/main と同じ値に戻った                          |
| 主要操作                 | 「出典」リンクで出典表へ移り、固定ヘッダーに隠れない                                            |
| テスト・型・lint・ビルド | 通過（test 270 件）                                                                             |
| axe（基準比）            | 増加なし（24/24）                                                                               |
| 視覚回帰                 | take-home-500 の sp・pc だけ差分（意図した変更）                                                |
| 6 つの制約               | 遵守（静的 HTML 25 本で title・meta・JSON-LD・h1〜h3 が同一。増えた内部リンクは #sources だけ） |

## 前回の指摘の確認

| ID  | 状態   | メモ                                                           |
| --- | ------ | -------------------------------------------------------------- |
| B-1 | 直った |                                                                |
| B-2 | 直った | 768・1440 で図と内訳表の右端が一致                             |
| B-3 | 一部   | 内訳表は直った。出典表の項目列（375）と公表機関列（768）が残る |
| B-4 | 直った |                                                                |
| B-5 | 直った | D が Tab・Enter で移動を確認                                   |
| D-1 | 直った | 区切り線と残りの帯 7.63〜10.54:1（ライト）                     |
| D-2 | 副作用 | 「税↗」の 1 文字だけが次の行に残る（B-7）                      |
| D-3 | 直った |                                                                |

## 指摘（B: 画面）

### [Medium] B-3（続き）出典表の項目列と公表機関列がまだ語の途中で折れる

- 対象要素: SourceTable.tsx の項目列 `th`（`w-[34%]`）と公表機関の `td`
- 修正案（After）: 項目列を `w-[38%]`、公表機関の `td` に `[word-break:auto-phrase]`
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Low] B-6 二重下線のコンマの両脇に出る薄い点（`<wbr>` の副作用）

- 修正案（After）: この PR では直さない（spec 3-2 に既知の副作用として記録）。後で消すなら二重線を `border-double` で描く
- 理由（Why）: Nielsen heuristic #8 - Aesthetic and minimalist design

### [Low] B-7 出典のリンクで最後の 1 文字とアイコンだけが次の行に残る

- 対象要素: SourceTable.tsx の出典の `td`
- 修正案（After）: `[text-wrap:pretty]`
- 理由（Why）: Web Interface Guidelines - prevents widows

参考（画面全体）: R-1「数字で見る」・CTA の幅が図・表とそろわない（後続へ）、R-2 内訳表の「所得税（復興特別所得税含む）」が語の途中で折れる（この PR で直す）。

## 指摘（D: 品質・アクセシビリティ）

実行: typecheck / lint / format:check / test（270 件）/ test:a11y（24/24）/ test:visual（take-home-500 のみ差分）。`<wbr>` 入りの数字はコピー・textContent・ariaSnapshot とも「10,236,804円」のまま。

### [Low] D-4 幅 320・文字 200% で、手取りの数字が「804」と「円」の間で折れる

- 対象要素: TakeHomeFlow.tsx の `BreakAtCommas`
- 修正案（After）: 最後の桁の組と「円」を `whitespace-nowrap` で包む
- 理由（Why）: Web Interface Guidelines - prevents widows

## 次の周回で直すもの

B-3（続き）、B-7、R-2、D-4。B-6 は記録のみ。
