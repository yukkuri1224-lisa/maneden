# take-home-income レビュー記録 cycle-1

- 日付: 2026-12-04
- 対象コミット: 9a4f7d0（ブランチ claude/takehome-diagram）
- 撮影: reviews/take-home-income/cycle-1/（/take-home/500、default・dark）、reviews/take-home-income-300/、reviews/take-home-income-1500/（範囲の両端）。幅 375 / 768 / 1440

## 判定: 不合格（B の PR 範囲の採点 7/10 が合格ライン 8 に届かない）

| 条件                     | 結果                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| Critical / High          | 0 件 / 0 件                                                                                   |
| 採点（B）                | PR 範囲 7/10（3/4、Medium 3・Low 2）／画面全体（参考）6/10                                    |
| レイアウト崩れ           | なし（25 ページ × 320・375 幅で横スクロール 0）                                               |
| 主要操作                 | 入力なし。出典表 14 本と免責事項に Tab で止まり、固定ヘッダーに隠れない                       |
| テスト・型・lint・ビルド | 通過（test 270 件）                                                                           |
| axe（基準比）            | 増加なし（24/24）                                                                             |
| 視覚回帰                 | take-home-500 の sp・pc だけ差分（意図した変更）                                              |
| 6 つの制約               | 遵守（origin/main と静的 HTML 25 本を比較し、title・meta・JSON-LD・h1〜h3・内部リンクが同一） |

## 観点別（B）

| 観点                      | 評価   | メモ                                    |
| ------------------------- | ------ | --------------------------------------- |
| 1. 情報の階層             | ◎      | 図の中で手取りの数字が最も強い          |
| 2. タイポグラフィ         | ◎      |                                         |
| 3. 色とコントラスト       | ○      | 帯の意味の説明（B-4）                   |
| 4. 余白とリズム           | ◎      |                                         |
| 5. 整列                   | △      | 図と内訳表の幅（B-2）                   |
| 6. 数値の読みやすさ       | △      | 「約」の有無（B-1）                     |
| 7. フォーム               | 対象外 |                                         |
| 8. フィードバックとエラー | 対象外 |                                         |
| 9. レスポンシブ           | △      | 表の見出しセルが語の途中で折れる（B-3） |
| 10. ダークモード          | ○      | B-4                                     |
| 11. 一貫性                | △      | B-1                                     |

## 指摘（B: 画面）

### [Medium] B-1 流れ図と内訳表で、同じ手取りの額に「約」が付いたり付かなかったりする

- 対象要素: app/take-home/[income]/page.tsx の内訳表の手取りの行 `約{yen(r.netIncome)}`
- 修正案（After）: `{yen(r.netIncome)}`（月あたりの「約」は残す）
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Medium] B-2 768 / 1440 で流れ図と内訳表の右端がそろわない

- 対象要素: 内訳表の外枠 `mt-3 overflow-x-auto rounded-xl border`
- 修正案（After）: `max-w-2xl` を足して図と同じ列にする
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Medium] B-3 375 幅で表の見出しセルが語の途中で折れる

- 対象要素: 内訳表に足した 3 行の `th`、SourceTable の `th` / `td`（既存の「社会保険料（健保・厚年・雇用）」と「（月あたり…）」も）
- 修正案（After）: `[word-break:auto-phrase] [overflow-wrap:anywhere]`
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

### [Low] B-4 帯の「薄い藍」の意味が図の中に書かれていない

- 対象要素: TakeHomeFlow.tsx の注記
- 修正案（After）: 「薄い藍の帯は、その時点で残っているお金です。」を足す
- 理由（Why）: Nielsen heuristic #6 - Recognition rather than recall

### [Low] B-5 図から出典表へ行く道がない

- 対象要素: 注記と出典の section
- 修正案（After）: section に `id="sources"`、注記に「出典」へのページ内リンク
- 理由（Why）: Nielsen heuristic #10 - Help and documentation

## 指摘（D: 品質・アクセシビリティ）

実行: typecheck / lint / format:check / test（270 件）/ test:a11y（24/24）/ test:visual（take-home-500 の 2 件のみ差分）。静的 HTML 25 本の比較、25 ページ × 320・375 幅の実測、キーボード、文字 200%。出典 14 本の URL はリポジトリ内 9 本・確認済み 5 本で、出どころ不明は 0 本。

### [Medium] D-1 ライトモードの帯で、控除の区切りが見分けにくい（住民税と残りの帯 1.73:1 など）

- 対象要素: TakeHomeFlow.tsx の `FlowStrip`
- 修正案（After）: 各控除の帯の左端に `stroke-foreground` の 1px の区切り線（`vectorEffect="non-scaling-stroke"`）
- 理由（Why）: WCAG 2.2 SC 1.4.11 Non-text Contrast（文字で同じ情報があるため参考）

### [Low] D-2 外部リンクのアイコンが行末で 1 つだけ折り返す

- 対象要素: SourceTable.tsx の `<ExternalLink>`
- 修正案（After）: 資料名の最後の 1 文字とアイコンを `whitespace-nowrap` の span で包む
- 理由（Why）: Web Interface Guidelines - prevents widows

### [Low] D-3 spec の記述（外部リンク 10 本、リンクなし 3 行）が実装（14 本、すべてリンクあり）と合っていない

- 修正案（After）: spec を実装に合わせて書き直す
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

未確認: 375 幅・文字 200% で scrollWidth が origin/main の 507 から 537 に増えた原因。

## 後続 PR に送るもの

- 1440 幅で本文の段落が 1088px まで広がる（MASTER の本文 680px）
- 「月あたり約32.8万円」が 4 か所に出る
- h3「数字で見る」だけ書体の段階がそろわない
- 雇用保険料率の出典を、tool-sources.ts と guides.ts でも厚労省本省の資料にそろえる
- 1280 幅・文字 200% の横あふれ（origin/main から）

## 次の周回で直すもの

B-1、B-2、B-3、D-1、B-4、B-5、D-2、D-3、撮影対象の dark を出典表まで撮る、文字 200% の +30px の原因確認。
