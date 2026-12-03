# home レビュー記録 cycle-1

- 日付: 2026-12-03
- 対象コミット: 92c89b3（ブランチ claude/pr2-home）
- 撮影: reviews/home/cycle-1/（幅 375 / 768 / 1440、状態 default・dark）

## 判定: 不合格（B の PR 範囲の採点 7/10 が合格ライン 8 に届かない）

| 条件                     | 結果                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| Critical / High          | 0 件 / 0 件                                                                                  |
| 採点（B）                | PR 範囲 7/10（3/4、Medium 1 件）／画面全体（参考）7/10（Medium 1・Low 1）                    |
| レイアウト崩れ           | なし（3 幅・ライト / ダークとも横スクロールなし）                                            |
| 主要操作                 | 入力操作なし。スキップリンク → main → 主ボタンの順にフォーカスが進む                         |
| テスト・型・lint・ビルド | 通過（typecheck / lint / format:check / test 242 件 / build）                                |
| axe（基準比）            | 増加なし（24 passed、home は sp・pc とも 0 件）                                              |
| 視覚回帰                 | home の sp（ライト・ダーク）だけ差分。pc の home も約 0.25% 変化（閾値内）。意図した画面のみ |
| 6 つの制約               | 遵守（lib/calculators・lib/companies・schema に差分なし。明細は計算関数を呼ぶだけ）          |

## 前回の指摘の確認

| ID       | 状態   | メモ                                                                                         |
| -------- | ------ | -------------------------------------------------------------------------------------------- |
| S-1      | 直った | 明細が 所得税 −91,600円・手取り 3,939,652円（令和8年改正後）。計算関数から表示               |
| B-1      | 直った | 375・768 で 2×2、1440 で 4 列。数字の高さがそろう                                            |
| B-2      | 直った | 768 でガイド 1 列、タイトルが各 1 行                                                         |
| B-3      | 直った | ヒーローの罫、ランキングのリード、CTA 帯で語の途中の改行なし                                 |
| B-4      | 直った | 1440 でランキングが 768px 幅                                                                 |
| B-5      | 直った | 「株式会社 商船三井」「Aiロボティクス株式会社」。ただし新たに B-6                            |
| D-1〜D-8 | 直った | D-1・D-2 は focus-inset / focus-ring、D-5 はスキップリンク（見え方は D-9）、D-6 は dt の中へ |

## 観点別（B）

| 観点                      | 評価 | メモ                                 |
| ------------------------- | ---- | ------------------------------------ |
| 1. 情報の階層             | ◎    | 見出し → リード → 主 CTA → 手取り額  |
| 2. タイポグラフィ         | △    | 375 で「株／式会社」と折れる（B-6）  |
| 3. 色とコントラスト       | ◎    |                                      |
| 4. 余白とリズム           | ◎    | 角丸が rounded-xl でそろう           |
| 5. 整列                   | ◎    |                                      |
| 6. 数値の読みやすさ       | ◎    |                                      |
| 7. フォーム               | ◎    | 対象外                               |
| 8. フィードバックとエラー | ◎    | 対象外                               |
| 9. レスポンシブ           | ◎    |                                      |
| 10. ダークモード          | ◎    |                                      |
| 11. 一貫性                | ○    | 順位の数字だけ明朝（B-7、PR 前から） |

## 指摘（B: 画面）

### [Medium] B-6 375 幅でランキングの社名が「株／式会社」と語の途中で折れる

- 画面と幅: home / 375 / default-06（5 位）
- 対象要素: app/page.tsx のランキングの社名 `<span className="line-clamp-2 …">{formatCompanyName(company.name)}</span>`
- 問題（Before）: `truncate` を `line-clamp-2` にしたことで、`overflow-wrap: anywhere` により「マクニカホールディングス株／式会社」と折れる
- 修正案（After）: 表示時だけ「株式会社」を `whitespace-nowrap` の span で 1 塊にする（textContent は変えない）
- 理由（Why）: Nielsen heuristic #8 - Aesthetic and minimalist design

### [Low] B-7 ランキングの順位の数字だけ明朝（PR より前から。後続へ）

- 画面と幅: home / 375 default-06、768 default-04、1440 default-04
- 対象要素: 順位 `<span className="font-heading text-lg …">`
- 修正案（After）: `font-heading` を外し `font-medium`
- 理由（Why）: Nielsen heuristic #4 - Consistency and standards

## 指摘（D: 品質・アクセシビリティ）

実行: typecheck / lint / format:check / test（242 件）/ test:a11y（24 passed、増加なし）/ test:visual（home sp の 2 件のみ失敗、意図した差分）。Tab・Shift+Tab の一巡を 390 / 1440 で実測し、ヘッダーの下に隠れる要素 0 件。

### [Medium] D-9 スキップリンクの左右の余白が 0 で、文字が枠に接している

- 対象要素: app/layout.tsx のスキップリンク `sr-only … px-4 … focus:not-sr-only`
- 問題（Before）: Tailwind v4 の `focus:not-sr-only` が `padding: 0` を後から当て、`px-4` が消える（実測 padding-left 0px、100×44px）
- 修正案（After）: フォーカス時にも余白を当てる（`focus:px-4` を後勝ちにする）か、sr-only をやめて translate で出し入れする。computed padding-left 16px を確認
- 理由（Why）: Web Interface Guidelines - include skip link for main content

後続 PR に送るもの: 文字サイズ 200% で 390 幅のヒーローが横にはみ出す（origin/main でも同じ。WCAG 1.4.4）。

## 撮影の改善

375 の手取り行と 768 の実績帯の 1 行目が、固定ヘッダー（64px）の下に隠れてどのショットにも写っていなかった → 送り幅を「表示の高さ − 64px」に変更（e2e/capture.spec.ts）。

## 次の周回で直すもの

B-6、D-9。NFKC のテストに全角スペースの例を 1 件足す。B-7 と文字サイズ 200% は後続 PR へ。
