import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SliderField } from "@/components/common/SliderField";
import { formatManYen } from "@/lib/format";

// 手取りツールの年収欄と同じ条件（0〜3,000 万円、既定 500 万円）で共通部品の挙動を固定する。
function Harness({
  onChange,
  groupDigits,
}: {
  onChange: (value: number) => void;
  groupDigits?: boolean;
}) {
  const [value, setValue] = useState(5_000_000);
  return (
    <SliderField
      id="income"
      label="年収（額面）"
      value={value}
      min={0}
      max={30_000_000}
      step={100_000}
      unit="円"
      format={(v) => formatManYen(v, 0)}
      hint="ボーナス込みの年間総支給額"
      groupDigits={groupDigits}
      onChange={(v) => {
        onChange(v);
        setValue(v);
      }}
    />
  );
}

function setup({ groupDigits }: { groupDigits?: boolean } = {}) {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<Harness onChange={onChange} groupDigits={groupDigits} />);
  const field = screen.getByRole("textbox", { name: "年収（額面）" });
  return { onChange, user, field };
}

describe("SliderField", () => {
  it("数値にならない文字は値を置き換えず、blur でエラー文を出す", async () => {
    const { onChange, user, field } = setup();
    await user.clear(field);
    await user.type(field, "abc");
    await user.tab();

    expect(onChange).not.toHaveBeenCalled();
    expect(field).toHaveValue("abc");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field.getAttribute("aria-describedby")).toBe(
      "income-error income-hint",
    );
    expect(document.getElementById("income-error")).toHaveTextContent(
      "数字で入力してください。全角数字やカンマも使えます。計算には直前の値（500万円）を使っています。",
    );
  });

  it("上限を超えた値は丸めず、範囲のエラー文を出す", async () => {
    const { onChange, user, field } = setup();
    await user.clear(field);
    // 1 字ずつ打つと途中の「4000000」などが有効になるため、貼り付けで一度に入れる
    await user.paste("40000000");
    await user.tab();

    expect(onChange).not.toHaveBeenCalled();
    expect(document.getElementById("income-error")).toHaveTextContent(
      "0〜30,000,000円の範囲で入力してください。",
    );
  });

  it("空欄で blur するとエラー文を出し、正しい値を打つと消える", async () => {
    const { onChange, user, field } = setup();
    await user.clear(field);
    await user.tab();

    expect(onChange).not.toHaveBeenCalled();
    expect(document.getElementById("income-error")).toHaveTextContent(
      "年収（額面）を入力してください。",
    );

    await user.type(field, "6000000");
    expect(onChange).toHaveBeenLastCalledWith(6_000_000);
    expect(document.getElementById("income-error")).toBeNull();
    expect(field).not.toHaveAttribute("aria-invalid");
    expect(field.getAttribute("aria-describedby")).toBe("income-hint");
  });

  it("全角数字とカンマを受け付ける", async () => {
    const { onChange, user, field } = setup();
    await user.clear(field);
    await user.type(field, "８，０００，０００");

    expect(onChange).toHaveBeenLastCalledWith(8_000_000);
    expect(document.getElementById("income-error")).toBeNull();
  });

  it("groupDigits を渡すと、blur 後に桁区切りで表示する", async () => {
    const { onChange, user, field } = setup({ groupDigits: true });
    expect(field).toHaveValue("5,000,000");

    await user.clear(field);
    await user.type(field, "8000000");
    expect(field).toHaveValue("8000000");

    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(8_000_000);
    expect(field).toHaveValue("8,000,000");
  });

  it("groupDigits がなければ桁区切りなしのまま（他ツールの既定）", () => {
    const { field } = setup();
    expect(field).toHaveValue("5000000");
  });
});
