import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 親ディレクトリ (C:\Users\nre10) の lockfile を誤検出しないよう、
  // ワークスペースのルートをこのプロジェクトに固定する。
  turbopack: {
    root: import.meta.dirname,
  },
  async redirects() {
    return [
      // 慣用的な短い法務URLを正規ページへ集約する。
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      // www 付きのホストを正規ホスト（apex）へ 301 で集約する。
      // www.maneden.com が 200 を返していたため、検索エンジンに www 版の URL が
      // 登録されていた（ラッコキーワードで www.maneden.com/companies/4914 を確認、2026-12-03）。
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.maneden.com" }],
        destination: "https://maneden.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
