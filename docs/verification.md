# 検証の仕組み（自動テストと CI）

まねでんの変更は、人やエージェントが手で確かめるのではなく、ここに書いた検査が通ったかどうかで判断する。
PR と main への push のたびに GitHub Actions（`.github/workflows/ci.yml`）が全部を実行する。

## 一度に全部回す

```bash
pnpm verify
```

中身は次の順番。前の段階が失敗したらそこで止まる。

| 段階           | コマンド            | 何を守るか                                                                                                                                                                          | 目安時間 |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 整形           | `pnpm format:check` | 差分のノイズ                                                                                                                                                                        | 数秒     |
| lint           | `pnpm lint`         | React のフックの誤用など                                                                                                                                                            | 10 秒    |
| 型             | `pnpm typecheck`    | 型の不整合                                                                                                                                                                          | 10 秒    |
| 単体テスト     | `pnpm test`         | 計算ロジック・SEO ヘルパー・データ（約 260 件）                                                                                                                                     | 10 秒    |
| 本番ビルド     | `pnpm build`        | 静的生成 1,670 ページが作れること                                                                                                                                                   | 35 秒    |
| **SEO 検査**   | `pnpm check:seo`    | 全ページの title・description・canonical・robots・h1・OGP・JSON-LD、内部リンク切れ、サイトマップとの整合、title / description の重複、孤立ページ                                    | 2 秒     |
| **操作の E2E** | `pnpm test:e2e`     | 全 14 ツールが JS エラーなしで表示される。手取りの金額が計算ロジックと 1 円単位で一致する。入力すると URL が変わり、その URL で同じ結果が復元される。スマホ幅で横スクロールが出ない | 25 秒    |
| a11y           | `pnpm test:a11y`    | axe の違反が基準線より増えない                                                                                                                                                      | 30 秒    |
| 見た目の回帰   | `pnpm test:visual`  | 主要 12 画面 × 2 幅 + ダーク 2 画面                                                                                                                                                 | 70 秒    |

E2E・a11y・見た目は本番ビルドを `pnpm start` で立ち上げて検査する（Playwright が自動で起動する）。

## SEO 検査（`scripts/check-built-seo.ts`）

月 1 万 PV の目標に直結する検査。ビルドが書き出した HTML をそのまま読むので、検索エンジンが見るものと同じものを検査できる。

- **エラー（CI が赤になる）**: title / description が 1 個でない、h1 が 1 個でない、canonical が自分自身を指していない、og:url が canonical と違う、og:image がない、JSON-LD が壊れている、内部リンク切れ、サイトマップの URL が存在しない・noindex・canonical と違う・重複、index 可能なページ同士で title / description が重複、どこからもリンクされていないページ
- **警告（赤にはしない）**: title が 70 文字超、description が 50 文字未満か 160 文字超、robots メタが複数
- 詳細は `.next/seo-check-report.json`。CI では成果物（verify-results）として 14 日保存される
- ルールを足すときは、先に `tests/verify/check-built-seo.test.ts` に「壊れたページを見つけられること」のテストを書く

実行には Node 22.18 以上が必要（`.ts` をそのまま実行する）。

## テスト中は外部に通信しない

`playwright.config.ts` で外部への通信をすべて止めている。`app/layout.tsx` は GA4 と AdSense を常に読み込むので、
止めないとテストでページを開くたびに本番の PV と広告表示として数えられ、PV の数字が水増しされたり、
AdSense の「無効なトラフィック」になったりする。新しいテストもこの設定の下で動く。

## main を守る設定（リポジトリの管理者が行う）

CI は結果を出すだけで、赤のままでもマージはできてしまう。GitHub の Settings → Rules（または Branches）で
`main` にルールを作り、次を必須にすると、検査を通らない変更が本番に出なくなる。

- Require a pull request before merging
- Require status checks to pass: `検証（静的検査・単体・ビルド・SEO・E2E）`
- `依存の脆弱性` は Next.js を更新して緑になってから必須にする（`IMPOSSIBLE.md` を参照）

## 期待画像を更新するとき

見た目を意図して変えた PR に `update-snapshots` ラベルを付ける。CI と同じ環境（Ubuntu 24.04、Playwright 標準の
Chrome、`e2e/fontconfig/` のフォント設定）で期待画像を撮り直し、PR のブランチにコミットする（`.github/workflows/update-snapshots.yml`）。
撮り直した画像は PR の Files changed で前後を見比べて確認する。

手元や作業環境で `pnpm test:visual:update` を使わないこと。ブラウザの版やフォントが違うと、CI とは 1% 前後ずれた画像になる
（`IMPOSSIBLE.md` の 9）。手元の `pnpm test:visual` は、差分の傾向を見る参考として使う。
