import { describe, expect, it } from "vitest";

import {
  checkPage,
  checkSite,
  extractPageInfo,
  parseSitemap,
  toInternalPath,
  type PageInfo,
} from "@/scripts/check-built-seo";

const SITE = "https://maneden.com";

/** 検査に通る最小のページ HTML */
function html(
  path: string,
  opts: {
    title?: string;
    description?: string;
    canonical?: string | null;
    robots?: string[];
    h1?: number;
    jsonLd?: string[];
    links?: string[];
  } = {},
): string {
  const canonical =
    opts.canonical === undefined ? `${SITE}${path}` : opts.canonical;
  const title = opts.title ?? `ページ ${path} | まねでん`;
  const description =
    opts.description ??
    `${path} の説明文です。検索結果に表示される要約として十分な長さになるよう、五十文字以上を書いておきます。`;
  return [
    "<!DOCTYPE html><html><head>",
    `<title>${title}</title>`,
    `<meta name="description" content="${description}"/>`,
    ...(opts.robots ?? ["index, follow"]).map(
      (r) => `<meta name="robots" content="${r}"/>`,
    ),
    canonical === null ? "" : `<link rel="canonical" href="${canonical}"/>`,
    canonical === null
      ? ""
      : `<meta property="og:url" content="${canonical}"/>`,
    `<meta property="og:image" content="${SITE}/opengraph-image"/>`,
    ...(
      opts.jsonLd ?? ['{"@context":"https://schema.org","@type":"WebPage"}']
    ).map((j) => `<script type="application/ld+json">${j}</script>`),
    "</head><body>",
    "<h1>見出し</h1>".repeat(opts.h1 ?? 1),
    ...(opts.links ?? []).map((l) => `<a class="x" href="${l}">link</a>`),
    "</body></html>",
  ].join("");
}

const page = (path: string, opts?: Parameters<typeof html>[1]): PageInfo =>
  extractPageInfo(path, html(path, opts));

const rules = (issues: { rule: string; level: string }[]) =>
  issues.filter((i) => i.level === "error").map((i) => i.rule);

describe("extractPageInfo", () => {
  it("head の要素と本文のリンクを取り出し、文字参照を戻す", () => {
    const info = extractPageInfo(
      "/a",
      html("/a", {
        title: "A &amp; B | まねでん",
        links: ["/b?x=1", "https://example.com"],
      }),
    );
    expect(info.titles).toEqual(["A & B | まねでん"]);
    expect(info.canonicals).toEqual([`${SITE}/a`]);
    expect(info.ogUrls).toEqual([`${SITE}/a`]);
    expect(info.h1Count).toBe(1);
    expect(info.jsonLd).toHaveLength(1);
    expect(info.links).toEqual(["/b?x=1", "https://example.com"]);
  });
});

describe("toInternalPath", () => {
  it.each([
    ["/tools/nisa?income=500#result", "/tools/nisa"],
    ["/tools/", "/tools"],
    [`${SITE}/guides`, "/guides"],
    [SITE, "/"],
    ["/", "/"],
    ["https://example.com/x", null],
    ["//cdn.example.com/x", null],
    ["mailto:a@example.com", null],
    ["#top", null],
  ])("%s → %s", (href, expected) => {
    expect(toInternalPath(href, SITE)).toBe(expected);
  });
});

describe("checkPage", () => {
  it("正しいページはエラーなし", () => {
    expect(rules(checkPage(page("/tools"), SITE))).toEqual([]);
  });

  it("title・description・h1 の欠落や重複を検出する", () => {
    const p = page("/x", { h1: 2 });
    p.titles = [];
    p.descriptions = ["a", "b"];
    expect(rules(checkPage(p, SITE))).toEqual(
      expect.arrayContaining(["title", "description", "h1"]),
    );
  });

  it("canonical が自分以外（別ページ・別ドメイン）を指していたらエラー", () => {
    expect(
      rules(checkPage(page("/x", { canonical: `${SITE}/y` }), SITE)),
    ).toContain("canonical");
    expect(
      rules(
        checkPage(
          page("/x", { canonical: "https://example.vercel.app/x" }),
          SITE,
        ),
      ),
    ).toContain("canonical");
  });

  it("index 可能なのに canonical がなければエラー、noindex なら不要", () => {
    expect(rules(checkPage(page("/x", { canonical: null }), SITE))).toContain(
      "canonical",
    );
    expect(
      rules(
        checkPage(page("/x", { canonical: null, robots: ["noindex"] }), SITE),
      ),
    ).toEqual([]);
  });

  it("壊れた JSON-LD と @type のない JSON-LD を検出する", () => {
    expect(
      rules(checkPage(page("/x", { jsonLd: ['{"@context":'] }), SITE)),
    ).toContain("json-ld");
    expect(
      rules(checkPage(page("/x", { jsonLd: ['{"name":"x"}'] }), SITE)),
    ).toContain("json-ld");
  });

  it("エラーページは検査しない", () => {
    const p = page("/_not-found", { canonical: null, h1: 0 });
    expect(checkPage(p, SITE)).toEqual([]);
  });
});

describe("checkSite", () => {
  const routes = (pages: PageInfo[], extra: string[] = []) =>
    new Set([...pages.map((p) => p.path), ...extra]);

  it("つながったサイトはエラーなし（トップの末尾スラッシュの違いは同一扱い）", () => {
    const pages = [
      page("/", { canonical: SITE, links: ["/tools", "/logo.png"] }),
      page("/tools", { links: ["/", "/tools/nisa?x=1"] }),
      page("/tools/nisa", { links: ["/tools"] }),
    ];
    expect(
      rules(
        checkSite({
          pages,
          routes: routes(pages, ["/logo.png"]),
          sitemapUrls: [`${SITE}/`, `${SITE}/tools`],
          siteUrl: SITE,
        }),
      ),
    ).toEqual([]);
  });

  it("内部リンク切れを検出する", () => {
    const pages = [page("/", { canonical: SITE, links: ["/tools/old"] })];
    expect(
      rules(
        checkSite({
          pages,
          routes: routes(pages),
          sitemapUrls: [],
          siteUrl: SITE,
        }),
      ),
    ).toEqual(["broken-link"]);
  });

  it("サイトマップの存在しない URL・noindex・重複・別ドメインを検出する", () => {
    const pages = [
      page("/", { canonical: SITE, links: ["/hidden"] }),
      page("/hidden", { robots: ["noindex"], canonical: null }),
    ];
    const issues = checkSite({
      pages,
      routes: routes(pages),
      sitemapUrls: [
        `${SITE}/missing`,
        `${SITE}/hidden`,
        `${SITE}/`,
        `${SITE}/`,
        "https://example.vercel.app/",
      ],
      siteUrl: SITE,
    });
    expect(issues.filter((i) => i.rule === "sitemap")).toHaveLength(4);
  });

  it("title と description の重複を検出する", () => {
    const pages = [
      page("/", { canonical: SITE, links: ["/a", "/b"] }),
      page("/a", { title: "同じ", description: "同じ説明" }),
      page("/b", { title: "同じ", description: "同じ説明" }),
    ];
    expect(
      rules(
        checkSite({
          pages,
          routes: routes(pages),
          sitemapUrls: [],
          siteUrl: SITE,
        }),
      ).sort(),
    ).toEqual(["duplicate-description", "duplicate-title"]);
  });

  it("どこからもリンクされていない index 可能なページを孤立として検出する（自己リンクは数えない）", () => {
    const pages = [
      page("/", { canonical: SITE }),
      page("/lonely", { links: ["/lonely"] }),
    ];
    const issues = checkSite({
      pages,
      routes: routes(pages),
      sitemapUrls: [],
      siteUrl: SITE,
    });
    expect(issues.map((i) => [i.rule, i.path])).toEqual([
      ["orphan", "/lonely"],
    ]);
  });
});

describe("parseSitemap", () => {
  it("loc を順に取り出す", () => {
    const xml =
      '<?xml version="1.0"?><urlset><url><loc>https://maneden.com/</loc></url><url><loc>https://maneden.com/a?x=1&amp;y=2</loc></url></urlset>';
    expect(parseSitemap(xml)).toEqual([
      "https://maneden.com/",
      "https://maneden.com/a?x=1&y=2",
    ]);
  });
});
