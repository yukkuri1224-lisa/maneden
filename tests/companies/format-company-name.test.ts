import { describe, expect, it } from "vitest";

import { formatCompanyName } from "@/lib/format";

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
