"use client";

import { type CSSProperties, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Minus, Plus, Menu, X } from "lucide-react";
import {
  budget,
  costs,
  examples,
  homes,
  monthlyNet,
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
      <span aria-hidden="true">給与明細</span>まねでん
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

function Basics({ compare }: { compare: () => void }) {
  return (
    <>
      <section className="lv-home">
        <div>
          <h2>どこで暮らす？</h2>
          <p>実家、一人暮らし、社員寮の生活費を比較。</p>
          <button className="lv-action" onClick={compare}>
            生活費を比べる
          </button>
        </div>
        <span className="lv-house" aria-hidden="true" />
      </section>
      <section className="lv-basics">
        <h2>給料のきほん</h2>
        <div>
          <details>
            <summary>額面と手取り、どう違う？</summary>
            <p>
              額面は会社から支給される総額。そこから社会保険料や税金などを引いた、実際に受け取るお金が手取りです。
            </p>
          </details>
          <details>
            <summary>給与明細の見方</summary>
            <p>
              「総支給額」から「控除合計」を引いた「差引支給額」を見てみましょう。寮費などがすでに引かれている場合は、生活費と二重に数えないようにしましょう。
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
    </>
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
  const net = monthlyNet(salary);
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
            <h1 ref={title} tabIndex={-1}>
              給料の先に、
              <br />
              暮らしが見える。
            </h1>
            <p>月給を変えて、手取りの目安をチェック。</p>
            <div className="lv-device">
              <div className="lv-salary">
                <h2>額面の月給</h2>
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
                <span aria-hidden="true" className="lv-pay" />
              </div>
              <div className="lv-net">
                <h2>毎月の手取り目安</h2>
                <b aria-live="polite">
                  <small>約</small>
                  {(net / 10000).toFixed(1)}
                  <small>万円</small>
                </b>
                <div className="lv-meter" aria-hidden="true">
                  <span style={{ width: (100 * net) / salary + "%" }} />
                </div>
                <button className="lv-action" onClick={() => go("costs")}>
                  生活費を試算する
                </button>
              </div>
            </div>
            <details className="lv-assume">
              <summary>住民税込みの月平均・計算条件</summary>
              <p>
                月給 × 12か月で年収{yen(salary * 12)}
                円。東京都・40歳未満・独身・扶養なし・賞与なしで、年間手取りを12で割ると月
                {yen(net)}円です。入社直後の振込額とは異なる場合があります。
              </p>
              <Link href="/tools/salary-take-home">条件を詳しく設定する</Link>
            </details>
          </section>
          <Basics compare={() => go("compare")} />
        </>
      )}

      {screen === "costs" && (
        <section className="lv-sheet">
          {back("salary", "手取りに戻る")}
          <h1 ref={title} tabIndex={-1}>
            毎月の生活費は？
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
          <p className="lv-note">金額は入力例です。自由に書き換えられます。</p>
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
            <span className="lv-pencil" aria-hidden="true" />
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
              {balance < 0 ? "毎月、足りないお金" : "毎月、残るお金"}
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
              <h2>
                いくら貯める？
                <span className="lv-pig" aria-hidden="true" />
              </h2>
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
              今の生活費では貯金に回せるお金がありません。家賃や食費を見直してみましょう。
            </p>
          )}
          <button className="lv-action" onClick={() => go("compare")}>
            別の暮らし方と比べる
          </button>
        </section>
      )}

      {screen === "compare" && (
        <section className="lv-sheet lv-comparison">
          {back("salary", "手取りに戻る")}
          <h1 ref={title} tabIndex={-1}>
            どこで暮らす？
          </h1>
          <p>手取り月{yen(net)}円で比べると</p>
          <span className="lv-house" aria-hidden="true" />
          <p className="lv-note">暮らし方を選ぶと生活費の例を編集できます。</p>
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
        {brand}
        <nav aria-label="サイト情報">{nav}</nav>
      </div>
    </div>
  );
}
