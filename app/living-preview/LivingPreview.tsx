"use client";

import { type CSSProperties, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";
import {
  budget,
  costs,
  examples,
  homes,
  monthlyPayslip,
  parseYen,
  type Home,
} from "./budget";

type Screen = "salary" | "costs" | "result" | "compare";
const yen = (n: number) => n.toLocaleString("ja-JP");
const name = (home: Home, key: string) =>
  key === "家賃"
    ? { 実家: "家に入れるお金", 社員寮: "寮費", 一人暮らし: "家賃" }[home]
    : key;
const links = [
  ["/tools", "計算ツール一覧"],
  ["/methodology", "計算の根拠"],
  ["/about", "運営者情報"],
] as const;

function Brand({ onHome }: { onHome: () => void }) {
  return (
    <button
      className="lv-brand"
      onClick={onHome}
      aria-label="まねでん 手取りに戻る"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 46 42"
        width="42"
        height="40"
        fill="none"
      >
        <path
          fill="currentColor"
          d="M7 34C3 23 5 4 19 2c10-2 17 4 18 14 1 5 4 10 7 13-2 2-5 2-8 0l-1 6C28 40 13 40 7 34Z"
        />
        <path
          fill="white"
          d="M15 33c-2-7-4-21 4-24 3-1 5 0 7 2 2-2 6-3 8 2l1 15-4 6Z"
        />
        <circle cx="22" cy="15" r="1.6" fill="currentColor" />
        <circle cx="31" cy="15" r="1.6" fill="currentColor" />
        <path fill="#e9a739" d="m24 18 4-2 4 2-4 2Z" />
        <g
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          transform="rotate(-9 25 30)"
        >
          <rect x="13" y="23" width="24" height="15" rx="1" fill="#fff" />
          <path d="m13 23 12 9 12-9" />
        </g>
        <path d="M8 20c0 8 5 12 11 10l-4-9Z" fill="currentColor" />
      </svg>
      まねでん
    </button>
  );
}

function Slider({
  label,
  min,
  max,
  value,
  onChange,
  step,
}: {
  label: string;
  step: number;
  min: number;
  max: number;
  value: number;
  onChange: (n: number) => void;
}) {
  const pct = max > min ? (100 * (value - min)) / (max - min) : 0;
  return (
    <input
      className="lv-range"
      aria-label={label}
      aria-valuetext={yen(value) + "円"}
      type="range"
      min={min}
      max={Math.ceil(max / step) * step}
      step={step}
      value={Math.ceil(value / step) * step}
      onChange={(e) => onChange(Math.min(max, e.target.valueAsNumber))}
      style={
        {
          "--track": `linear-gradient(to right, var(--aqua) ${pct}%, #dcdfe3 ${pct}%)`,
        } as CSSProperties
      }
    />
  );
}

function Basics() {
  return (
    <section className="lv-basics">
      <h2>給与明細の読み方</h2>
      <div>
        <details>
          <summary>額面と手取り、どう違う？</summary>
          <p>
            額面は会社から支給される総額。そこから社会保険料や税金などを引いた、実際に受け取るお金が手取りです。
          </p>
        </details>
        <details>
          <summary>振込額はどこを見る？</summary>
          <p>
            「総支給額」から「控除合計」を引いた「差引支給額」が振込額の目安です。寮費などの天引きがある場合は、控除欄も確認してください。
          </p>
        </details>
        <details>
          <summary>2年目の手取りはどう変わる？</summary>
          <p>
            住民税は前年の所得をもとに決まります。就職した翌年の6月から給与天引きが始まると、同じ月給でも手取りが減ることがあります。ここでは住民税を含めて試算しています。
            <a href="https://www.city.hiroshima.lg.jp/faq/zei/1002291/1028115/1028118/1006250.html">
              住民税の仕組み（広島市）
            </a>
          </p>
        </details>
      </div>
    </section>
  );
}

export function LivingPreview() {
  const [screen, setScreen] = useState<Screen>("salary");
  const [salary, setSalary] = useState(220000);
  const [home, setHome] = useState<Home>("一人暮らし");
  const [plans, setPlans] = useState(examples);
  const [goal, setGoal] = useState(30000);
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const title = useRef<HTMLHeadingElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { net, insurance, taxes } = monthlyPayslip(salary);
  const { balance, total, annual, free, savings } = budget(
    net,
    plans[home],
    goal,
  );
  const invalid = Object.values(draft).some((s) => parseYen(s) === null);
  const select = (h: Home) => {
    setHome(h);
    setDraft({});
  };
  function go(next: Screen) {
    setMenu(false);
    setScreen(next);
    window.requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  const back = (target: Screen, text: string) => (
    <button className="lv-back" onClick={() => go(target)}>
      <ChevronLeft size={18} />
      {text}
    </button>
  );
  const nav = links.map(([href, label]) => (
    <Link key={href} href={href}>
      {label}
    </Link>
  ));
  const brand = <Brand onHome={() => go("salary")} />;
  return (
    <div className="living-preview">
      <div
        className="lv-top"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setMenu(false);
            toggle.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
      >
        {brand}
        <button
          className="lv-menu"
          ref={toggle}
          aria-label={menu ? "メニューを閉じる" : "メニューを開く"}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav aria-label="まねでん" className={menu ? "lv-open" : ""}>
          {nav}
        </nav>
      </div>

      {screen === "salary" && (
        <>
          <section className="lv-hero">
            <div className="lv-salary">
              <h1 ref={title} tabIndex={-1}>
                手取り計算
              </h1>
              <p>月給（額面）</p>
              <div className="lv-stepper">
                <button
                  aria-label="月給を1万円減らす"
                  disabled={salary <= 150000}
                  onClick={() => setSalary(salary - 10000)}
                >
                  <Minus />
                </button>
                <b>
                  {salary / 10000}
                  <small>万円</small>
                </b>
                <button
                  aria-label="月給を1万円増やす"
                  disabled={salary >= 500000}
                  onClick={() => setSalary(salary + 10000)}
                >
                  <Plus />
                </button>
              </div>
              <Slider
                label="額面の月給"
                min={150000}
                max={500000}
                step={10000}
                value={salary}
                onChange={setSalary}
              />

              <div className="lv-scale" aria-hidden="true">
                <span>15万円</span>
                <span>50万円</span>
              </div>
            </div>
            <section className="lv-payslip" aria-label="給与明細の試算">
              <div className="lv-caption">
                給 与 明 細 <span>月平均</span>
              </div>
              <dl>
                <div>
                  <dt>総支給額</dt>
                  <dd>
                    {yen(salary)}
                    <small>円</small>
                  </dd>
                </div>
                <div>
                  <dt>社会保険料</dt>
                  <dd>
                    − {yen(insurance)}
                    <small>円</small>
                  </dd>
                </div>
                <div>
                  <dt>所得税・住民税</dt>
                  <dd>
                    − {yen(taxes)}
                    <small>円</small>
                  </dd>
                </div>
              </dl>
              <div className="lv-net">
                <h2>手取りの目安</h2>
                <b aria-live="polite">
                  {yen(net)}
                  <small>円</small>
                </b>
              </div>
            </section>
            <div className="lv-next">
              <button className="lv-action" onClick={() => go("costs")}>
                生活費を試算する
                <ArrowRight size={19} />
              </button>
              <button className="lv-compareLink" onClick={() => go("compare")}>
                実家・一人暮らし・社員寮を比べる
                <ChevronRight size={15} />
              </button>
            </div>
            <details className="lv-assume">
              <summary>計算条件</summary>
              <p>
                年収{yen(salary * 12)}
                円（月給×12か月）。東京都・40歳未満・独身・扶養なし・賞与なしで試算。手取りは住民税を含む年額の月平均で、初任給の振込額とは異なる場合があります。円未満の丸め差は税額に含めています。
              </p>
              <Link href="/tools/salary-take-home">条件を変更して計算する</Link>
            </details>
          </section>
          <Basics />
        </>
      )}

      {screen === "costs" && (
        <section className="lv-sheet">
          {back("salary", "手取りに戻る")}
          <h1 ref={title} tabIndex={-1}>
            毎月の生活費
          </h1>
          <p>手取りの目安　{yen(net)}円</p>
          <div className="lv-tabs" role="group" aria-label="暮らし方">
            {homes.map((h) => (
              <button
                key={h}
                aria-pressed={h === home}
                disabled={invalid && home !== h}
                onClick={() => {
                  if (h !== home) select(h);
                }}
              >
                {h}
              </button>
            ))}
          </div>
          <p className="lv-note">金額は編集できます（初期値は一例です）。</p>
          {costs.map((key) => {
            const amount = draft[key] ?? yen(plans[home][key]);
            const error = parseYen(amount) === null;
            return (
              <label key={key} className="lv-row">
                <span>{name(home, key)}</span>
                <input
                  inputMode="numeric"
                  aria-label={name(home, key) + "（円）"}
                  aria-invalid={error}
                  value={amount}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const n = parseYen(raw);
                    setDraft((d) => ({ ...d, [key]: raw }));
                    if (n !== null)
                      setPlans((prev) => ({
                        ...prev,
                        [home]: { ...prev[home], [key]: n },
                      }));
                  }}
                  onBlur={() => {
                    if (!error)
                      setDraft((d) => {
                        const next = { ...d };
                        delete next[key];
                        return next;
                      });
                  }}
                />
                円
              </label>
            );
          })}
          {invalid && (
            <p role="alert">0〜9,999,999円の整数で入力してください。</p>
          )}
          <div className="lv-total">
            <h2>生活費の合計</h2>
            <b
              className={total >= 1000000 ? "lv-large" : undefined}
              aria-live="polite"
            >
              {invalid ? "—" : yen(total)}
              <small>円</small>
            </b>

            <button
              disabled={invalid}
              className="lv-action"
              onClick={() => go("result")}
            >
              残るお金を見る
            </button>
          </div>
        </section>
      )}

      {screen === "result" && (
        <section className="lv-sheet">
          {back("costs", "生活費を変更")}
          <div className="lv-balance">
            <h1 ref={title} tabIndex={-1}>
              {balance < 0 ? "毎月の不足額" : "毎月残るお金"}
            </h1>
            <b
              className={Math.abs(balance) >= 1000000 ? "lv-large" : undefined}
            >
              {yen(Math.abs(balance))}
              <small>円</small>
            </b>
            <p>
              手取り {yen(net)}円 − 生活費 {yen(total)}円
            </p>
          </div>
          {balance > 0 ? (
            <div className="lv-saving">
              <h2>毎月の貯金額</h2>
              <b>
                {yen(savings)}
                <small>円</small>
              </b>
              <Slider
                label="毎月の貯金額"
                min={0}
                max={balance}
                step={1000}
                value={savings}
                onChange={setGoal}
              />
              <dl aria-live="polite">
                <div>
                  <dt>自由に使えるお金</dt>
                  <dd>月 {yen(free)}円</dd>
                </div>
                <div>
                  <dt>1年で貯まるお金</dt>
                  <dd>{yen(annual)}円</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="lv-review">
              {balance < 0
                ? "生活費が手取りを超えています。"
                : "手取りと生活費が同額です。"}
            </p>
          )}
          <button className="lv-action" onClick={() => go("compare")}>
            暮らし方を比べる
          </button>
        </section>
      )}

      {screen === "compare" && (
        <section className="lv-sheet lv-comparison">
          {back("salary", "手取りに戻る")}
          <h1 ref={title} tabIndex={-1}>
            暮らし方の比較
          </h1>
          <p>手取り　月{yen(net)}円</p>

          <p className="lv-note">各行から生活費を変更できます。</p>
          {homes.map((h) => {
            const estimate = budget(net, plans[h], goal);
            return (
              <button
                key={h}
                onClick={() => {
                  select(h);
                  go("costs");
                }}
              >
                <span>
                  {h}
                  <small>生活費 {yen(estimate.total)}円</small>
                </span>
                <span>
                  <small>
                    {estimate.balance < 0 ? "毎月の不足" : "毎月残るお金"}
                  </small>
                  {yen(Math.abs(estimate.balance))}円
                </span>
                <ChevronRight size={18} />
              </button>
            );
          })}
          <button
            className="lv-back"
            onClick={() => {
              setDraft({});
              go("result");
            }}
          >
            {home}の結果を見る
            <ChevronRight size={18} />
          </button>
        </section>
      )}
      <div className="lv-bottom">
        <small>© まねでん</small>
        <nav aria-label="サイト情報">{nav}</nav>
      </div>
    </div>
  );
}
