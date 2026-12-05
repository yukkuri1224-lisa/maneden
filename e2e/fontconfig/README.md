# 期待画像を撮った環境のフォント設定

`e2e/__screenshots__/` の期待画像は、Ubuntu 24.04 に下の 2 つの fontconfig 設定を入れた環境で撮影した。
CI（`.github/workflows/ci.yml`）は同じフォントを入れ、この 2 ファイルを `/etc/fonts/conf.d/` に置いてから見た目の回帰を実行する。

- `12-unhinted-grayscale.conf`: ヒンティングなし・グレースケールのアンチエイリアス
- `56-prefer-inter.conf`: `system-ui` / `ui-sans-serif` / `sans-serif` の代替フォントを Inter にする

Web フォント（Geist・Zen Kaku Gothic New・Noto Serif JP）にない文字は、この代替フォントで描かれる。
設定がずれると、全画面で 1〜2% の画素差や高さの違いが出る（2026-12-03 に CI で確認、`IMPOSSIBLE.md` の 9）。
