# tool-salary-take-home レビュー記録 cycle-1

- 日付: 2026-12-03
- 対象コミット: da9d181（ブランチ claude/pr3-salary）
- 撮影: reviews/tool-salary-take-home/cycle-1/（幅 375 / 768 / 1440、状態 input・result（800 万）・error（"abc"）・error-range・zero（年収 0）・below-floor（年収 10 万）・dark）

## 判定: 不合格（B の PR 範囲の採点 7/10 が合格ライン 8 に届かない）

| 条件                     | 結果                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Critical / High          | 0 件 / 0 件                                                                                                 |
| 採点（B）                | PR 範囲 7/10（3/4、Medium 2・Low 1）／画面全体（参考）7/10                                                  |
| レイアウト崩れ           | なし（3 幅・ライト / ダークとも横スクロールなし）                                                           |
| 主要操作                 | 動作（入力の反映、不正入力で直前の値を保持、URL のクエリ形式は不変、年収 0・下限割れの状態分け）            |
| テスト・型・lint・ビルド | 通過（typecheck / lint / format:check / test 256 件 / build）                                               |
| axe（基準比）            | 増加なし（24/24）                                                                                           |
| 視覚回帰                 | 手取りツールの 4 枚だけ差分（意図した画面）。SliderField を使う他ツールは差分なし・9 ツールは実測で間隔不変 |
| 6 つの制約               | 遵守（lib/calculators・schema・lib/companies に差分なし）                                                   |

## 前回の指摘の確認

| ID（design-system 記録）                | spec | 状態             | メモ                                                                       |
| --------------------------------------- | ---- | ---------------- | -------------------------------------------------------------------------- |
| B-1 Critical（年収 0 で手取りマイナス） | S-1  | 直った           | 年収 0 は案内、10 万円は「計算できない年収です」と理由。負の手取りは出ない |
| B-2 High（不正入力が黙って 0）          | S-2  | 直った           | 欄の下にエラー文、aria-invalid / describedby / aria-live。直前の値で計算   |
| B-3 High（375 の凡例の折り返し）        | S-5  | 直った           | 1 列の割合表示                                                             |
| B-5 Medium（4 枚カード）                | S-4  | 直った           | 1 枚の明細                                                                 |
| B-6 Medium（ドーナツの左右の空き）      | S-5  | 直った           | sm 以上でグラフと凡例が横並び                                              |
| B-7 Medium（桁区切りなし）              | S-3  | 直った           | 「8,000,000」                                                              |
| B-8 Medium（375 で結果が 2 画面目）     | S-7  | 直った           | 年収欄の下に要約                                                           |
| 「気に／なる企業」（Low）               | S-8  | 直った           |                                                                            |
| A-1 ダークのツールチップ                | S-6  | 直った（D 実測） | 15.36:1                                                                    |
| A-2 ドーナツで Tab が止まる             | S-6  | 直った（D 実測） | 扇形はすべて tabindex=-1                                                   |

## 観点別（B）

| 観点                      | 評価 | メモ                                 |
| ------------------------- | ---- | ------------------------------------ |
| 1. 情報の階層             | ◎    | 3 状態とも最初に目に入るものが正しい |
| 2. タイポグラフィ         | ○    | 理由文で金額が語と別の行（B-14）     |
| 3. 色とコントラスト       | △    | 答えの二重下線が朱に見えない（B-12） |
| 4. 余白とリズム           | ◎    |                                      |
| 5. 整列                   | ◎    |                                      |
| 6. 数値の読みやすさ       | ◎    |                                      |
| 7. フォーム               | ◎    |                                      |
| 8. フィードバックとエラー | △    | 年収 0 の要約リンク（B-13）          |
| 9. レスポンシブ           | ◎    |                                      |
| 10. ダークモード          | △    | B-12 と同じ                          |
| 11. 一貫性                | ◎    |                                      |

## 指摘（B: 画面）

### [Medium] B-12 答えの二重下線が 1440 とダークで朱に見えず、「円」の手前で途切れる

- 画面と幅: 1440 / input-01・result-01・dark-01、768 / result-02・dark-02 ほか
- 対象要素: components/tools/salary-take-home/ResultPanel.tsx の `<p className="answer-underline … sm:text-6xl">` と `<span className="ml-0.5 …">円</span>`
- 問題（Before）: 1px の二重線が藍灰色の細線に見え、`ml-0.5` の余白で線が切れる
- 修正案（After）: 「円」の `ml-0.5` を外し、`<p>` に `sm:[text-decoration-thickness:2px]`。`.answer-underline`（home と共用）は変えない
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Medium] B-13 年収 0 のとき、要約の「年収を入力」が結果欄へのリンクになっている

- 画面と幅: 375 / zero-01（768 も同じ）
- 対象要素: SalaryTakeHomeTool.tsx の要約 `<a href="#salary-result">`（state === "empty"）
- 修正案（After）: empty のときはリンクにせず `<span className="text-sm text-muted-foreground">年収を入れると表示</span>`
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Low] B-14 下限割れの理由文で、金額が直前の語と別の行に分かれる

- 対象要素: ResultPanel.tsx の理由文 `年収{formatYen(income)}`・`（年{formatYen(result.socialInsurance)}）`
- 修正案（After）: それぞれ `whitespace-nowrap` の span で包む
- 理由（Why）: Web Interface Guidelines - Non-breaking spaces

## 指摘（D: 品質・アクセシビリティ）

実行: typecheck / lint / format:check / test（256 件）/ build / test:a11y（24/24）/ test:visual（手取りツール 4 枚のみ差分）。本番ビルドでエラー表示、年収 0・下限割れ、桁区切りのキーボード操作と URL、グラフのフォーカス、ツールチップのコントラストを実測。

### [Medium] D-1 ダークで、不正入力時の入力欄の枠が通常時より薄い（2.42:1）

- 対象要素: components/ui/input.tsx の `dark:aria-invalid:border-destructive/50`
- 修正案（After）: `dark:aria-invalid:border-destructive`
- 理由（Why）: Web Interface Guidelines - Interactive states increase contrast

### [Low] D-2 年収 0 の要約リンクの行き先（B-13 と同じ）

### [Low] D-3 要約リンクで移動しても、フォーカスが結果欄に入らない

- 対象要素: ResultPanel.tsx の `<div id="salary-result">`
- 修正案（After）: `tabIndex={-1}`（outline を消さない）
- 理由（Why）: WCAG 2.2 SC 2.4.3 Focus Order

## 次の周回で直すもの

B-12、B-13（= D-2）、D-1、B-14、D-3。
