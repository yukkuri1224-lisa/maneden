import { describe, expect, it } from "vitest";

import { formatCompanyName, shortCompanyName } from "@/lib/format";

describe("formatCompanyName", () => {
  it("全角英字を半角にする", () => {
    expect(formatCompanyName("Ａｉロボティクス株式会社")).toBe(
      "Aiロボティクス株式会社",
    );
  });

  it("全角英字と全角記号を半角にする", () => {
    expect(formatCompanyName("株式会社三井Ｅ＆Ｓ")).toBe("株式会社三井E&S");
  });

  it("全角スペースを半角スペースにする", () => {
    expect(formatCompanyName("株式会社　商船三井")).toBe("株式会社 商船三井");
  });

  it("全角英数字・記号を含まない社名は変えない", () => {
    expect(formatCompanyName("三井不動産株式会社")).toBe("三井不動産株式会社");
  });
});

describe("shortCompanyName", () => {
  it("前に付いた株式会社を外す", () => {
    expect(shortCompanyName("株式会社ラクス")).toBe("ラクス");
  });

  it("後ろに付いた株式会社を外す", () => {
    expect(shortCompanyName("マツダ株式会社")).toBe("マツダ");
  });

  it("全角スペースをはさんだ株式会社も外し、全角英字は半角にする", () => {
    expect(shortCompanyName("株式会社　商船三井")).toBe("商船三井");
    expect(shortCompanyName("株式会社三菱ＵＦＪフィナンシャル・グループ")).toBe(
      "三菱UFJフィナンシャル・グループ",
    );
  });

  it("法人格がない社名はそのまま返す", () => {
    expect(shortCompanyName("トヨタ自動車")).toBe("トヨタ自動車");
  });
});
