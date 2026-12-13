import { expect, test, type Page } from "@playwright/test";

import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
import { formatYen } from "@/lib/format";
import { tools } from "@/lib/tools-registry";

import { KEY_PAGES } from "./pages";

/**
 * 操作と動作の E2E テスト（見た目の比較ではなく、使えることを確かめる）。
 * 本番ビルドに対して実行する: `pnpm build && pnpm test:e2e`
 *
 * - 全ツール: 表示時に JS のエラー（ハイドレーション不一致を含む）が出ない
 * - 手取り計算: 画面の数字が計算ロジック（単体テスト済み）と 1 円単位で一致する。
 *   入力を変えると結果と URL が変わり、その URL を開き直すと同じ結果が出る（共有リンク）
 * - スマホ幅: 主要画面に横スクロールが出ない
 */

/**
 * テストでは読み込めないと分かっているリソース。外部（GA4・AdSense）は playwright.config.ts の
 * proxy で止めており、/_vercel/ の計測スクリプトは Vercel 上にしか存在しない。
 */
function isExpectedMissing(url: string): boolean {
  if (!url) return false;
  const u = new URL(url);
  return u.hostname !== "localhost" || u.pathname.startsWith("/_vercel/");
}

/** ページで起きた JS エラーと console.error を集める（上の想定内の読み込み失敗は除く） */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (isExpectedMissing(msg.location().url)) return;
    errors.push(`console.error: ${msg.text()} (${msg.location().url})`);
  });
  return errors;
}

test.describe("全ツールが JS エラーなしで表示される", () => {
  for (const tool of tools) {
    test(tool.href, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "pc", "PC 幅だけで確認する");
      const errors = collectErrors(page);
      const res = await page.goto(tool.href, { waitUntil: "networkidle" });
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});

test.describe("会社員の手取り計算", () => {
  const BASE = {
    isOver40: false,
    hasSpouse: false,
    dependents: 0,
    prefecture: "tokyo",
  };
  const hero = (page: Page) =>
    page
      .getByText("年間手取り額（概算）")
      .locator("xpath=following-sibling::p[1]");

  test("共有 URL の条件で、計算ロジックと同じ金額が出る", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(
      "/tools/salary-take-home?inc=5000000&o40=0&sp=0&dep=0&pref=tokyo",
    );
    const expected = calculateSalaryTakeHome({ ...BASE, income: 5_000_000 });
    await expect(hero(page)).toHaveText(formatYen(expected.netIncome));
    expect(errors).toEqual([]);
  });

  test("入力を変えると結果と URL が変わり、その URL を開き直すと同じ結果になる", async ({
    page,
  }) => {
    await page.goto(
      "/tools/salary-take-home?inc=5000000&o40=0&sp=0&dep=0&pref=tokyo",
    );
    const input = page.locator("#income");
    await input.fill("7000000");
    await input.blur();

    const expected = calculateSalaryTakeHome({ ...BASE, income: 7_000_000 });
    await expect(hero(page)).toHaveText(formatYen(expected.netIncome));
    await expect(page).toHaveURL(/[?&]inc=7000000(&|$)/);

    const shared = page.url();
    await page.goto("about:blank");
    await page.goto(shared);
    await expect(hero(page)).toHaveText(formatYen(expected.netIncome));
    // 入力欄は桁区切りで表示する（手取り計算ツールの改修 PR 13 以降）
    await expect(page.locator("#income")).toHaveValue("7,000,000");
  });

  test("範囲外の値は上限・下限に丸められ、画面が壊れない", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/tools/salary-take-home?inc=abc&dep=-3&pref=unknown");
    await expect(hero(page)).toHaveText(/^[\d,]+円$/);
    await page.locator("#income").fill("999999999999");
    await expect(hero(page)).toHaveText(/^[\d,]+円$/);
    expect(errors).toEqual([]);
  });
});

test.describe("スマホ幅で横スクロールが出ない", () => {
  for (const { name, path } of KEY_PAGES) {
    test(name, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "sp", "スマホ幅だけで確認する");
      await page.goto(path, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("ふるさと納税の残額とリセット、共有URLを確認する", async ({ page }) => {
  await page.goto("/tools/furusato-tax", { waitUntil: "networkidle" });
  const input = page.locator("#donated");
  const status = page.locator("#remaining");
  await expect(status).toContainText("残りの目安");
  const initial = await status.innerText();
  const limit = Number(initial.replace(/[^0-9]/g, ""));
  expect(limit).toBeGreaterThan(0);
  const url = page.url();

  await input.fill("１，０００");
  await expect(status).toContainText(formatYen(limit - 1000));
  await input.fill(String(limit));
  await expect(status).toHaveText("残りの目安は0円です");
  await input.fill(String(limit + 1000));
  await expect(status).toContainText("1,000円超えています");
  await input.fill("-1");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(url);

  await page.getByRole("button", { name: "リセット", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(status).toHaveText(initial);
});
