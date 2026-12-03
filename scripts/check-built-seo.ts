/**
 * ビルド後の全ページ SEO 検査。
 *
 * `pnpm build` が書き出した `.next/server/app/**\/*.html`（約 1,670 枚）を読み、
 * 検索エンジンに見える形（title・description・canonical・robots・h1・OGP・構造化データ・
 * 内部リンク・サイトマップ）を機械的に確かめる。人が 1 枚ずつ開いて見る代わりのもの。
 *
 * 実行: `pnpm build && pnpm check:seo`（Node 22.18 以上の型除去で .ts をそのまま実行する）
 * 結果: エラーが 1 件でもあれば終了コード 1。詳細は `.next/seo-check-report.json`。
 *
 * 判定ロジックは純粋関数としてこのファイルから export し、`tests/verify/check-built-seo.test.ts`
 * で単体テストしている。新しいルールを足すときは、先にテストを書くこと。
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

/** 1 ページから取り出した、SEO に関わる情報 */
export interface PageInfo {
  /** "/" 始まりのパス（例 "/tools/nisa"） */
  path: string;
  titles: string[];
  descriptions: string[];
  canonicals: string[];
  robots: string[];
  ogUrls: string[];
  ogImages: string[];
  h1Count: number;
  /** JSON-LD の生の文字列 */
  jsonLd: string[];
  /** a 要素の href（生の値） */
  links: string[];
}

export interface Issue {
  level: "error" | "warning";
  rule: string;
  path: string;
  message: string;
}

/** 検索結果に出さない前提のページ（エラーページ）。個別の検査を省く */
export const NON_CONTENT_PATHS = new Set(["/_not-found", "/_global-error"]);

const decodeEntities = (s: string): string =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");

/** タグの属性を取り出す（Next.js の出力は属性値を必ず二重引用符で囲む） */
function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decodeEntities(m[1]) : undefined;
}

function metaContents(
  html: string,
  key: "name" | "property",
  value: string,
): string[] {
  const out: string[] = [];
  for (const tag of html.match(/<meta\s[^>]*>/g) ?? []) {
    if (attr(tag, key) === value) out.push(attr(tag, "content") ?? "");
  }
  return out;
}

/** HTML 文字列から PageInfo を作る */
export function extractPageInfo(path: string, html: string): PageInfo {
  const titles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/g)].map((m) =>
    decodeEntities(m[1]).trim(),
  );
  const canonicals = (html.match(/<link\s[^>]*>/g) ?? [])
    .filter((tag) => attr(tag, "rel") === "canonical")
    .map((tag) => attr(tag, "href") ?? "");
  const jsonLd = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ].map((m) => m[1]);
  const links = (html.match(/<a\s[^>]*>/g) ?? [])
    .map((tag) => attr(tag, "href"))
    .filter((h): h is string => h !== undefined);

  return {
    path,
    titles,
    descriptions: metaContents(html, "name", "description"),
    canonicals,
    robots: metaContents(html, "name", "robots"),
    ogUrls: metaContents(html, "property", "og:url"),
    ogImages: metaContents(html, "property", "og:image"),
    h1Count: (html.match(/<h1[\s>]/g) ?? []).length,
    jsonLd,
    links,
  };
}

/** robots メタに noindex が 1 つでも含まれるか（Google は最も厳しい指定を採る） */
export function isNoindex(page: PageInfo): boolean {
  return page.robots.some((r) => /noindex/i.test(r));
}

/**
 * href をサイト内のパスに正規化する。外部リンク・mailto・ページ内リンクは null。
 * クエリとハッシュは落とす（静的ページの存在確認が目的のため）。
 */
export function toInternalPath(href: string, siteUrl: string): string | null {
  let h = href.trim();
  if (h === "" || h.startsWith("#")) return null;
  if (h.startsWith(siteUrl)) h = h.slice(siteUrl.length) || "/";
  if (!h.startsWith("/") || h.startsWith("//")) return null;
  h = h.split(/[?#]/)[0];
  if (h.length > 1 && h.endsWith("/")) h = h.slice(0, -1);
  try {
    return decodeURI(h);
  } catch {
    return h;
  }
}

/** 1 ページ単位の検査 */
export function checkPage(page: PageInfo, siteUrl: string): Issue[] {
  if (NON_CONTENT_PATHS.has(page.path)) return [];
  const issues: Issue[] = [];
  const err = (rule: string, message: string) =>
    issues.push({ level: "error", rule, path: page.path, message });
  const warn = (rule: string, message: string) =>
    issues.push({ level: "warning", rule, path: page.path, message });

  if (page.titles.length !== 1 || !page.titles[0])
    err("title", `title が ${page.titles.length} 個（1 個で空でないこと）`);
  if (page.descriptions.length !== 1 || !page.descriptions[0])
    err(
      "description",
      `meta description が ${page.descriptions.length} 個（1 個で空でないこと）`,
    );
  if (page.h1Count !== 1)
    err("h1", `h1 が ${page.h1Count} 個（1 個であること）`);

  const expected = siteUrl + (page.path === "/" ? "/" : page.path);
  const expectedAlt = page.path === "/" ? siteUrl : expected;
  if (!isNoindex(page)) {
    if (page.canonicals.length !== 1) {
      err("canonical", `canonical が ${page.canonicals.length} 個`);
    } else if (![expected, expectedAlt].includes(page.canonicals[0])) {
      err(
        "canonical",
        `canonical が自分自身を指していない: ${page.canonicals[0]}（期待 ${expected}）`,
      );
    }
    if (page.ogUrls.length !== 1 || page.ogUrls[0] !== page.canonicals[0])
      err(
        "og:url",
        `og:url が canonical と一致しない: ${page.ogUrls.join(", ")}`,
      );
    if (page.ogImages.length === 0) err("og:image", "og:image がない");
  }
  if (page.robots.length > 1)
    warn(
      "robots",
      `robots メタが ${page.robots.length} 個: ${page.robots.join(" / ")}`,
    );

  page.jsonLd.forEach((raw, i) => {
    try {
      const data = JSON.parse(raw) as unknown;
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        if (
          typeof item !== "object" ||
          item === null ||
          !("@context" in item) ||
          !("@type" in item || "@graph" in item)
        )
          err("json-ld", `JSON-LD ${i + 1} 番目に @context / @type がない`);
      }
    } catch {
      err("json-ld", `JSON-LD ${i + 1} 番目が JSON として読めない`);
    }
  });

  const t = page.titles[0] ?? "";
  if (t.length > 70)
    warn("title-length", `title が ${t.length} 文字（長すぎると切れる）`);
  const d = page.descriptions[0] ?? "";
  if (d && (d.length < 50 || d.length > 160))
    warn(
      "description-length",
      `description が ${d.length} 文字（50〜160 文字が目安）`,
    );
  return issues;
}

export interface SiteCheckInput {
  pages: PageInfo[];
  /** HTML 以外も含めた、ビルドに存在するパス（画像・robots.txt・public 配下など） */
  routes: Set<string>;
  /** sitemap.xml の loc（絶対 URL） */
  sitemapUrls: string[];
  siteUrl: string;
}

/** サイト全体の検査（リンク切れ・サイトマップ・重複・孤立ページ） */
export function checkSite(input: SiteCheckInput): Issue[] {
  const { pages, routes, sitemapUrls, siteUrl } = input;
  const issues: Issue[] = [];
  const byPath = new Map(pages.map((p) => [p.path, p]));

  // 1. 内部リンク切れ。同じリンク先はページごとに 1 回だけ数える
  const inbound = new Map<string, number>();
  for (const page of pages) {
    const seen = new Set<string>();
    for (const href of page.links) {
      const target = toInternalPath(href, siteUrl);
      if (target === null || seen.has(target)) continue;
      seen.add(target);
      if (target.startsWith("/_next/")) continue;
      if (!routes.has(target)) {
        issues.push({
          level: "error",
          rule: "broken-link",
          path: page.path,
          message: `リンク先が存在しない: ${href}`,
        });
      } else if (target !== page.path) {
        inbound.set(target, (inbound.get(target) ?? 0) + 1);
      }
    }
  }

  // 2. サイトマップ: 載っている URL はすべて存在し、index 可能で、canonical が自分自身
  const seenLoc = new Set<string>();
  for (const loc of sitemapUrls) {
    if (seenLoc.has(loc))
      issues.push({
        level: "error",
        rule: "sitemap",
        path: loc,
        message: "サイトマップに同じ URL が 2 回ある",
      });
    seenLoc.add(loc);
    if (!loc.startsWith(siteUrl)) {
      issues.push({
        level: "error",
        rule: "sitemap",
        path: loc,
        message: `サイトマップの URL が ${siteUrl} で始まっていない`,
      });
      continue;
    }
    const path = toInternalPath(loc, siteUrl) ?? loc;
    const page = byPath.get(path);
    if (!page) {
      issues.push({
        level: "error",
        rule: "sitemap",
        path,
        message: "サイトマップの URL に対応するページがビルドにない",
      });
    } else if (isNoindex(page)) {
      issues.push({
        level: "error",
        rule: "sitemap",
        path,
        message: "noindex のページがサイトマップに載っている",
      });
    } else if (toInternalPath(page.canonicals[0] ?? "", siteUrl) !== path) {
      issues.push({
        level: "error",
        rule: "sitemap",
        path,
        message: `サイトマップの URL と canonical が違う: ${page.canonicals[0]}`,
      });
    }
  }

  // 3. index 可能なページ同士の title / description の重複
  const indexable = pages.filter(
    (p) => !NON_CONTENT_PATHS.has(p.path) && !isNoindex(p),
  );
  for (const key of ["titles", "descriptions"] as const) {
    const groups = new Map<string, string[]>();
    for (const p of indexable) {
      const v = p[key][0];
      if (v) groups.set(v, [...(groups.get(v) ?? []), p.path]);
    }
    for (const [value, paths] of groups) {
      if (paths.length < 2) continue;
      issues.push({
        level: "error",
        rule: key === "titles" ? "duplicate-title" : "duplicate-description",
        path: paths[0],
        message: `${paths.length} ページで同じ値（${paths.slice(0, 5).join(", ")}${paths.length > 5 ? " ほか" : ""}）: ${value.slice(0, 60)}`,
      });
    }
  }

  // 4. 孤立ページ: index 可能なのに、どのページからもリンクされていない
  for (const p of indexable) {
    if (p.path === "/") continue;
    if (!inbound.get(p.path))
      issues.push({
        level: "error",
        rule: "orphan",
        path: p.path,
        message: "どのページからも内部リンクされていない（クロールされにくい）",
      });
  }
  return issues;
}

/** sitemap.xml から loc を取り出す */
export function parseSitemap(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    decodeEntities(m[1].trim()),
  );
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const toUrlPath = (rel: string): string => "/" + rel.split(sep).join("/");

function main(): void {
  const root = process.cwd();
  const appDir = join(root, ".next", "server", "app");
  if (!existsSync(appDir)) {
    console.error(
      "`.next/server/app` がありません。先に `pnpm build` を実行してください。",
    );
    process.exit(2);
  }
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://maneden.com"
  ).replace(/\/$/, "");

  const files = walk(appDir);
  const pages: PageInfo[] = [];
  const routes = new Set<string>();
  for (const file of files) {
    const rel = relative(appDir, file);
    if (rel.endsWith(".html")) {
      const base = rel.slice(0, -".html".length);
      const path = base === "index" ? "/" : toUrlPath(base);
      routes.add(path);
      pages.push(extractPageInfo(path, readFileSync(file, "utf8")));
    } else if (rel.endsWith(".body")) {
      // robots.txt・sitemap.xml・opengraph-image・アイコンなどのルート
      routes.add(toUrlPath(rel.slice(0, -".body".length)));
    }
  }
  const publicDir = join(root, "public");
  if (existsSync(publicDir))
    for (const file of walk(publicDir))
      routes.add(toUrlPath(relative(publicDir, file)));

  const sitemapFile = join(appDir, "sitemap.xml.body");
  const sitemapUrls = existsSync(sitemapFile)
    ? parseSitemap(readFileSync(sitemapFile, "utf8"))
    : [];

  const issues = [
    ...(sitemapUrls.length === 0
      ? [
          {
            level: "error" as const,
            rule: "sitemap",
            path: "/sitemap.xml",
            message: "sitemap.xml がない、または URL が 0 件",
          },
        ]
      : []),
    ...pages.flatMap((p) => checkPage(p, siteUrl)),
    ...checkSite({ pages, routes, sitemapUrls, siteUrl }),
  ];

  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const byRule = (list: Issue[]) =>
    Object.entries(
      list.reduce<Record<string, number>>((acc, i) => {
        acc[i.rule] = (acc[i.rule] ?? 0) + 1;
        return acc;
      }, {}),
    )
      .map(([r, n]) => `${r}: ${n}`)
      .join(", ") || "なし";

  writeFileSync(
    join(root, ".next", "seo-check-report.json"),
    JSON.stringify(
      { siteUrl, pages: pages.length, sitemapUrls: sitemapUrls.length, issues },
      null,
      2,
    ),
  );

  console.log(
    `SEO 検査: ${pages.length} ページ / サイトマップ ${sitemapUrls.length} URL`,
  );
  console.log(`  エラー ${errors.length} 件（${byRule(errors)}）`);
  console.log(`  警告   ${warnings.length} 件（${byRule(warnings)}）`);
  for (const i of errors.slice(0, 50))
    console.log(`  ✗ [${i.rule}] ${i.path}: ${i.message}`);
  if (errors.length > 50) console.log(`  …ほか ${errors.length - 50} 件`);
  console.log("  詳細: .next/seo-check-report.json");
  process.exit(errors.length > 0 ? 1 : 0);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
