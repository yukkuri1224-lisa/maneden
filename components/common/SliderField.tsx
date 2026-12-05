"use client";

import { useState } from "react";
import { CircleAlert } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { parseLooseNumber } from "@/lib/parse";

/**
 * スライダー＋数値入力が連動する共通の数値入力フィールド。
 * 数値入力は全角・カンマを許容する（HIG #12）。
 * 数値にならない文字・空欄・範囲外は値を置き換えず、欄の下にエラー文で伝える（WCAG 3.3.1）。
 * 計算には直前の有効な値を使い続ける。
 */
export function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  format,
  hint,
  groupDigits = false,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  format: (value: number) => string;
  hint?: string;
  /** 欄の表示を「8,000,000」のように桁区切りにする（打っている間は打った文字のまま） */
  groupDigits?: boolean;
  onChange: (value: number) => void;
}) {
  const clampNum = (n: number) =>
    Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min;

  // 打っている途中の文字（null のときは value を表示する）と、エラー文を出すかどうか
  const [draft, setDraft] = useState<string | null>(null);
  const [showError, setShowError] = useState(false);

  // 外から value が変わり、打っている文字と一致しないとき（URL の復元など）は下書きとエラーを捨てる
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (draft !== null && parseLooseNumber(draft) !== value) {
      setDraft(null);
      setShowError(false);
    }
  }

  const validate = (
    raw: string,
  ): { ok: true; value: number } | { ok: false; message: string } => {
    const used = `計算には直前の値（${format(value)}）を使っています。`;
    if (raw.trim() === "") {
      return { ok: false, message: `${label}を入力してください。${used}` };
    }
    const n = parseLooseNumber(raw);
    if (n === null) {
      return {
        ok: false,
        message: `数字で入力してください。全角数字やカンマも使えます。${used}`,
      };
    }
    if (n < min || n > max) {
      return {
        ok: false,
        message: `${min.toLocaleString("ja-JP")}〜${max.toLocaleString("ja-JP")}${unit}の範囲で入力してください。${used}`,
      };
    }
    return { ok: true, value: n };
  };

  const display =
    groupDigits && Number.isInteger(value)
      ? value.toLocaleString("ja-JP")
      : String(value);

  const check = draft === null ? null : validate(draft);
  const message = showError && check && !check.ok ? check.message : null;
  const describedBy =
    [message && `${id}-error`, hint && `${id}-hint`]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        <span className="text-sm font-semibold tabular-nums">
          {format(value)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        aria-label={label}
        onValueChange={(v) => {
          setDraft(null);
          setShowError(false);
          onChange(clampNum(typeof v === "number" ? v : (v[0] ?? min)));
        }}
      />
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          value={draft ?? display}
          aria-invalid={message ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const next = validate(raw);
            if (next.ok) {
              setShowError(false);
              onChange(next.value);
            }
          }}
          onBlur={() => {
            if (draft === null) return;
            const next = validate(draft);
            if (next.ok) {
              setDraft(null);
            } else {
              setShowError(true);
            }
          }}
          className="tabular-nums"
        />
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
      {/* 器は常に置き、中身だけ出し入れする（blur 後に次の欄へ移っても読み上げられる）。
          空のときは流れから外し、欄とヒントの間隔を今と同じに保つ */}
      <div aria-live="polite" className="empty:absolute">
        {message && (
          <p
            id={`${id}-error`}
            className="flex items-start gap-1.5 text-sm font-medium text-destructive"
          >
            <CircleAlert className="mt-[0.2em] size-4 shrink-0" aria-hidden />
            {message}
          </p>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
