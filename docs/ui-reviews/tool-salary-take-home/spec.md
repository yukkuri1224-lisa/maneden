# PR 3 会社員の手取り計算ツール 改修仕様

- 作成: 2026-12-03（シニア UI デザイナー A）
- ブランチ: `claude/pr3-salary`（最新 main。PR 1 デザインシステム・PR 2 トップ反映済み）
- 対象: `/tools/salary-take-home`
- 方針: 「明細書のように、数字が主役」（Calm Precision）。結果を MASTER 6 の「明細」パターンにそろえ、入力の誤りを欄の下で伝える
- 実装: フロントエンド担当 C。値はこのファイルと `design-system/maneden/MASTER.md` に従う
- 入力: `reviews/tool-salary-take-home/cycle-0/`（375 / 768 / 1440、input・result（年収 800 万）・error（"abc"）・dark）、
  `docs/ui-reviews/design-system/{cycle-1,cycle-2}.md`、`docs/ui-reviews/rubric.md`、`docs/ui-reviews/home/spec.md`（書式と明細の実装）

## 0. 範囲

| ファイル                                                   | 内容                                                              | 理由                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------- |
| `components/tools/salary-take-home/ResultPanel.tsx`        | 本 PR の中心。明細化と 3 つの状態（S-1・S-4）                     | B-1・B-5                                                 |
| `components/tools/salary-take-home/SalaryTakeHomeTool.tsx` | 状態の判定、共有文、グラフ枠の差し替え、リセット（S-1・S-2・S-7） | B-1・B-2・B-8                                            |
| `components/tools/salary-take-home/BreakdownChart.tsx`     | 凡例と配置、ツールチップ、フォーカス（S-5・S-6）                  | B-3・B-6・新規                                           |
| `components/tools/salary-take-home/InputPanel.tsx`         | 桁区切りの指定、375 の結果の要約（S-3・S-7）                      | B-7・B-8                                                 |
| `app/tools/salary-take-home/page.tsx`                      | 導入文の改行 1 か所（S-8）。文字列は変えない                      | cycle-2 の Low                                           |
| `components/common/SliderField.tsx`                        | 入力のエラー表示（S-2）と桁区切りの任意 prop（S-3）               | B-2 の原因がこの部品の `?? min` にある。理由と影響は S-2 |
| `tests/components/slider-field.test.tsx`（新規）           | S-2・S-3 の回帰テスト                                             | 共通部品の挙動を固定する                                 |
| `e2e/capture-targets.ts`                                   | 撮影状態を 3 つ追加、error のコメント更新（S-9）                  | B-1 の状態を毎周回撮る                                   |
| `design-system/maneden/MASTER.md`                          | 4 章・6 章に 2 行追記（6 章の文面をそのまま）                     | 「円」の大きさと入力エラーの型を全ツールの基準にする     |

触らないもの: `lib/calculators/`（`schema.ts` の `INCOME_MIN` を含む）、`lib/parse.ts`、`lib/format.ts`、`lib/companies/`、
`page.tsx` の `metadata`・JSON-LD 2 種・`faqs`・`salaryExamples`・見出し（h1 1 つ → h2 → h3）、URL クエリ（`inc` `o40` `sp` `dep` `pref`）、
`components/ui/*`、`ShareBar`・`WorkedExamples` など他の共通部品。新しい色トークンは足さない（ダークの追加定義も不要。使うのは既存の
`--destructive` `--popover` `--border` `--highlight` `--chart-*`）。

**計算ロジックに触れる必要: なし。** B-1 は表示側の状態分けで直る（S-1）。年収の下限を上げる案は 7 章に選択肢として残す。

---

## 1. 前回の指摘の現状（cycle-0 の撮影とコードで確認）

B-5〜B-8 は記録に詳細がないため、cycle-0 の撮影とコードから確かめ直して次のとおり特定した（ID は記録の番号を引き継ぐ）。

| ID          | 重大度   | 現状（確認した撮影・コード）                                                                                                                                                                                                                                                                             | 扱い |
| ----------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| B-1         | Critical | 残っている。375/error-02 で「−131,702円」「月あたり約 -1.1万円」「手取り率 0.0%」。テスト関数で確認: 年収 0 → −131,702円、10 万 → −32,202円（40 歳以上は −137,340円・−37,840円）、20 万で正。年収 1 万を打つと手取り率 −1217.5%。社会保険料の下限（等級表の 1 等級）で、年収 10 万円以下は手取りが必ず負 | S-1  |
| B-2         | High     | 残っている。`SliderField` の `onChange(clampNum(parseLooseNumber(raw) ?? min))` で、"abc" も空欄も即座に 0 になる（375/error-01 の欄が「0」）。欄を消して打ち直すだけで 0 の結果が一瞬出る。上限超え（4,000 万）も黙って 3,000 万に変わる                                                                | S-2  |
| B-3         | High     | 残っている。375/result-03 で凡例「社会保険料」「1,164,964円」がともに 2 行に折れる（2 列 × 約 134px に、点 + 5 字 + 11 字が入らない）                                                                                                                                                                    | S-5  |
| B-5         | Medium   | 結果の 4 枚のカードに、差し引く額（社会保険料・所得税・住民税）と性質の違う「給与所得」が同じ見た目で並ぶ。マイナス表記がなく、額面から何を引いて手取りになるかが読めない。MASTER 6「計算結果: 明細パターン」が未適用                                                                                    | S-4  |
| B-6         | Medium   | 768/result-02・1440/result-01〜02: 内訳カード（内幅 約 672px）の中央に 224px のドーナツ、左右に約 220px の空白。凡例は `justify-between` で項目名と金額が約 280px 離れる                                                                                                                                 | S-5  |
| B-7         | Medium   | 年収欄が「8000000」と桁区切りなしで表示され、百万と千万を読み違えやすい（全幅で同じ）                                                                                                                                                                                                                    | S-3  |
| B-8         | Medium   | 375 で入力カードが約 770px あり、結果の数字は 2 画面目（375/result-02 の y≈380）。年収を変えても同じ画面で結果が見えない                                                                                                                                                                                 | S-7  |
| cycle-2 Low | Low      | 375 の導入文が「…から、気に／なる企業の年収で…」で折れる（375/input-01）                                                                                                                                                                                                                                 | S-8  |

**新しく見つかったもの**

| ID  | 重大度 | 内容                                                                                                                                                                          | 扱い |
| --- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| A-1 | Medium | ダークのツールチップ: Recharts の既定で背景 `#fff`、項目の文字は区画の色。ダークの `chart-1`（`oklch(0.74 0.11 262)`）は白の上で 2.32:1（WCAG 1.4.3 未満）                    | S-6  |
| A-2 | Medium | Recharts 3 の `Pie` は `rootTabIndex` の既定が 0 で、ドーナツが Tab で止まる。凡例と明細に同じ数値があり、止まる意味がない。フォーカスの線が見えなければ WCAG 2.4.7 で High   | S-6  |
| A-3 | Low    | 結果の主カードが `rounded-md`（MASTER 5 のカードは `rounded-xl`）。60px の数字に同じ大きさの「円」が付き、漢字 1 字が数字より重く見える（PR 2 spec 8 章で PR 3 に送られた件） | S-4  |

---

## 2. 変更一覧

### S-1 [Critical] 結果の 3 つの状態（B-1）

- 対象: `SalaryTakeHomeTool.tsx` の `result` の直後、`ResultPanel.tsx` 全体、内訳カードの `CardContent`、`ShareBar` の `shareText`
- Before: 年収 0 でも 10 万円でも計算結果をそのまま表示。「−131,702円」「手取り率 0.0%」「月あたり約 -1.1万円」、共有文「年収0万円の手取りは-13.2万円（手取り率0.0%）でした！」、ドーナツは社会保険料だけの 1 色
- After: `SalaryTakeHomeTool.tsx` で状態を決め、`ResultPanel` に `state` と `income` を渡す（計算関数は今と同じ呼び方）

  ```ts
  // ResultPanel.tsx で export する
  export type ResultState = "empty" | "belowFloor" | "ok";

  // SalaryTakeHomeTool.tsx
  const state: ResultState =
    input.income <= 0 ? "empty" : result.netIncome < 0 ? "belowFloor" : "ok";
  ```

  | 状態         | 条件              | 主カードの表示（S-4 の構造の中）                                                                                                                                                                                                                                                                                                                                                                             | 明細（S-4）                                                       | 内訳カード                                                                                              | 共有                    |
  | ------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------- |
  | `empty`      | 年収 0 円         | ラベルの下に `<p className="mt-3 text-base text-muted-foreground">年収（額面）を入力すると、ここに手取り額と内訳を表示します。</p>`。数字・手取り率の行は出さない                                                                                                                                                                                                                                            | 出さない                                                          | `<p className="text-sm text-muted-foreground">年収（額面）を入力すると、内訳のグラフを表示します。</p>` | `shareText={undefined}` |
  | `belowFloor` | 手取りが 0 円未満 | ラベルの下に `<p className="mt-2 text-xl font-bold sm:text-2xl">手取りを計算できない年収です</p>` と `<p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">社会保険料には下限があり、年収{formatYen(income)}では社会保険料（年{formatYen(result.socialInsurance)}）が年収を上回ります。このツールは、会社の健康保険・厚生年金に加入する会社員を前提にしています。</p>`。手取り率の行は出さない | 出す（事実なので）。手取り行はない構造（S-4）なので負の数は出ない | `<p className="text-sm text-muted-foreground">手取りがマイナスになるため、グラフは表示しません。</p>`   | `shareText={undefined}` |
  | `ok`         | それ以外          | S-4 のとおり                                                                                                                                                                                                                                                                                                                                                                                                 | 出す                                                              | 今と同じ `LazyMount` + `BreakdownChart`                                                                 | 今の文面のまま          |
  - `useCountUp(state === "ok" ? result.netIncome : 0)` にする（負の値から正の値へ数える途中で「−」が一瞬出ないように）
  - `ShareBar` は `shareText` が `undefined` なら X ボタンを出さない既存の挙動を使う。「リンクをコピー」と注記は全状態で出す
  - 内訳カードの見出し「年収の内訳」は全状態で残す（カードの位置が変わらない）
  - 文言の「年収{…}」は `formatYen` の結果（例「年収100,000円」）。`formatManYen(…, 0)` は 5,000 円が「1万円」になるので使わない

- 理由: rubric 1「計算結果が誤って見える」= Critical。Nielsen heuristic #9 - Help users recognize, diagnose, and recover from errors（負の手取りではなく、計算できない理由を示す）

### S-2 [High] 不正な入力を欄の下で伝える（B-2、`SliderField` の変更）

- 対象: `components/common/SliderField.tsx`（`<Input id={id} …>` の `onChange`、`hint` の `<p>`）
- Before: 数値にならない文字・空欄・範囲外を `?? min` と `clampNum` で黙って置き換える。表示も計算も 0 になり、何も伝えない
- After（挙動）:

  | 入力（全角数字・カンマ・空白は今の `parseLooseNumber` のまま許容） | 計算（`onChange`）                 | 欄の文字   | エラー文（`label` `unit` `min` `max` `format` は props）                                                                                          |
  | ------------------------------------------------------------------ | ---------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `min`〜`max` の数                                                  | すぐ反映（今と同じ）               | 打ったまま | なし                                                                                                                                              |
  | 空欄                                                               | 反映しない（直前の有効な値のまま） | 空欄のまま | `{label}を入力してください。計算には直前の値（{format(value)}）を使っています。`                                                                  |
  | 数値にならない（"abc"、"-"）                                       | 反映しない                         | 打ったまま | `数字で入力してください。全角数字やカンマも使えます。計算には直前の値（{format(value)}）を使っています。`                                         |
  | 範囲外（負の数、`max` 超え）                                       | 反映しない（丸めない）             | 打ったまま | `{min.toLocaleString("ja-JP")}〜{max.toLocaleString("ja-JP")}{unit}の範囲で入力してください。計算には直前の値（{format(value)}）を使っています。` |

  手取りツールでの例: "abc" →「数字で入力してください。全角数字やカンマも使えます。計算には直前の値（500万円）を使っています。」、
  "40000000" →「0〜30,000,000円の範囲で入力してください。計算には直前の値（500万円）を使っています。」
  （範囲を `format` で書かないのは、住宅ローンの `format` が 0 を「なし」と返すなど、範囲の文に使えない部品があるため）

- 出すタイミング: 欄から離れたとき（blur）に初めて出す。一度出たら、打つたびに判定し直し、有効になった時点で消す（打ち始めの "-" などで赤くしない）
- 状態の持ち方（実装の目安）:
  - `draft: string | null`（`null` のときは `value` を表示）と `showError: boolean` を `useState` で持つ
  - 欄の `onChange`: `setDraft(raw)`。有効なら `onChange(n)`。`showError` が立っていれば判定し直す
  - 欄の `onBlur`: 有効なら `setDraft(null)`（S-3 の整形に戻す）。無効なら `setShowError(true)`、`draft` は残す
  - スライダーの `onValueChange`: `setDraft(null)`・`setShowError(false)` してから今と同じ `onChange`
  - 外から `value` が変わり、`parseLooseNumber(draft)` と一致しないとき（URL の復元など）は `draft` とエラーを消す。`useEffect` ではなく
    「前回の props を state に持つ」書き方（`const [prev, setPrev] = useState(value); if (value !== prev) { … }`）で行う
- マークアップ（入力の行の直後、`hint` の前）:

  ```tsx
  <div aria-live="polite">
    {showError && (
      <p
        id={`${id}-error`}
        className="flex items-start gap-1.5 text-sm font-medium text-destructive"
      >
        <CircleAlert className="mt-[0.2em] size-4 shrink-0" aria-hidden />
        {message}
      </p>
    )}
  </div>;
  {
    hint && (
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
    );
  }
  ```

  - `CircleAlert` は `lucide-react`（v1 で存在を確認済み）
  - `<Input>` に `aria-invalid={showError || undefined}` と `aria-describedby`（`showError` のとき `${id}-error ${id}-hint`、それ以外は `${id}-hint`。hint がなければその分を省く）
  - 枠の赤は `components/ui/input.tsx` の既存の `aria-invalid:border-destructive` がそのまま効く（ui は変えない）
  - `aria-live` の器は常に描画し、中身だけ出し入れする（blur 後にフォーカスが次の欄へ移っても読み上げられる）

- コントラスト: `--destructive` 対 `--card` はライト 5.37:1・ダーク 6.08:1（WCAG 1.4.3 の 4.5:1 を満たす）
- 共通部品を変える理由と影響: 原因が `SliderField` の 1 か所にあり、手取りツールだけで直すと同じ値の置き換えが 11 ツール（bonus-take-home・
  furusato-tax・gift-tax・hourly-wage・ideco・inheritance-tax・mortgage・nisa・real-estate-yield・retirement-tax・subsidy-finder）に残る。
  有効な値を打っている間は見た目も挙動も今と同じで、変わるのは「不正な値で黙って min になる」「範囲外を黙って丸める」がエラー文になる点だけ。
  props は増やさない（S-3 の任意 prop を除く）ので、他ツールのコードは変えない
- テスト `tests/components/slider-field.test.tsx`（`@testing-library/react` + `user-event`。環境指定は `tests/hooks/use-url-synced-input.test.ts` に合わせる）:
  1. "abc" を打って blur → `onChange` が呼ばれない、`aria-invalid="true"`、`aria-describedby` に `income-error`、文に「数字で入力」
  2. "40000000"（max 30,000,000）→ `onChange` が呼ばれない、文に「0〜30,000,000円の範囲」
  3. 空欄にして blur → 文に「を入力してください」。続けて "6000000" → `onChange(6000000)`、エラー文が消え `aria-invalid` がない
  4. "８，０００，０００"（全角）→ `onChange(8000000)`
- 理由: WCAG 2.2 SC 3.3.1 Error Identification（誤りを特定し、テキストで伝える）。rubric 1 の High の例「不正な入力に何の表示もない」

### S-3 [Medium] 年収欄の桁区切り（B-7）

- 対象: `SliderField` の `<Input value={value}>`、`InputPanel.tsx` の `<SliderField id="income" …>`
- Before: 「8000000」
- After:
  - `SliderField` に任意の prop `groupDigits?: boolean`（既定 `false`）を足す。`draft === null` のときの表示を
    `groupDigits && Number.isInteger(value) ? value.toLocaleString("ja-JP") : String(value)` にする
  - `InputPanel.tsx` の年収だけ `groupDigits` を渡す。表示は「8,000,000」。打っている間は打った文字のまま、blur で整形（S-2）
  - 読み取りは今の `parseLooseNumber` がカンマを除くので変更不要。URL の `inc` は数値のまま（`encodeInputToParams` は変えない）
- 既定を `false` にする理由: 他ツールの欄の静止画が変わらないようにする（視覚回帰を手取りツールに限る）。他ツールへの展開は 8 章
- 理由: Nielsen heuristic #5 - Error prevention（桁の読み違いを防ぐ）

### S-4 [Medium] 結果を 1 枚の明細にする（B-5・A-3）

- 対象: `ResultPanel.tsx`（主カード `<div className="rounded-md border bg-card p-6 text-center sm:p-8">` と 4 枚の `Card` の格子）
- Before: 中央に大きな手取り、その下に 4 枚のカード（社会保険料・所得税・住民税・給与所得）。差し引きの関係が見えない
- After: 1 枚のカードに「答え → 明細 → 補足」を縦に並べる。4 枚の `Card` の格子は削除（`Card`・`CardContent` の import も外す）

  ```tsx
  <div id="salary-result" className="rounded-xl border bg-card p-6 sm:p-8">
    <div className="text-center">
      <p className="text-sm font-medium text-muted-foreground">
        年間手取り額（概算）
      </p>
      {/* state === "ok" */}
      <p className="answer-underline mt-2 text-4xl font-bold text-primary sm:text-6xl">
        {Math.round(net).toLocaleString("ja-JP")}
        <span className="ml-0.5 text-2xl sm:text-4xl">円</span>
      </p>
      <p className="mt-4 text-sm text-muted-foreground">
        手取り率{" "}
        <span className="font-semibold text-foreground">
          {formatPercent(result.netIncomeRate)}
        </span>{" "}
        ・ 月あたり約{" "}
        <span className="font-semibold text-foreground">
          {formatManYen(result.netIncome / 12)}
        </span>
      </p>
      {/* state === "empty" / "belowFloor" は S-1 の文 */}
    </div>

    {/* state !== "empty" */}
    <dl className="mx-auto mt-6 flex max-w-xl flex-col gap-3 border-t pt-6 text-sm sm:text-base">
      {rows.map((row) => (
        <div key={row.label} className="ledger-row">
          <dt className="flex flex-1 items-baseline gap-2 text-muted-foreground">
            <span className="shrink-0">{row.label}</span>
            <span className="ledger-leader" aria-hidden />
          </dt>
          <dd className="tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>

    {/* state === "ok" */}
    <p className="mx-auto mt-4 max-w-xl text-xs text-muted-foreground">
      給与所得（給与所得控除後）は{formatYen(result.salaryIncome)}
      です。所得税・住民税は、この金額から各種控除を引いて計算しています。
    </p>
  </div>
  ```

  - `rows`: 額面年収 `formatYen(income)` / 社会保険料・所得税・住民税は `v > 0 ? `−${formatYen(v)}` : "0円"`。マイナスは U+2212「−」（トップの明細・具体例と同じ）
  - 明細に「手取り」の行は置かない（同じ数字がすぐ上にあるため）。答えの印 `answer-underline`（朱の二重下線）は大きな数字に付ける
  - 「円」は数字の約 0.6 倍（375: 36px に 24px、sm 以上: 60px に 36px）。7 章の MASTER 追記で基準にする
  - 主カードの外側の `space-y-6` はそのまま（主カードと内訳カードの間 24px）

- 寸法の確認: 375 の内幅 293px に「−1,164,964円」16px 約 95px + 項目名 5 字 70px + リーダー最小 16px が入る。1440 の内幅約 660px で明細は 576px に収まり中央に置く。
  年収 3,000 万の手取り（8 桁 + 区切り 2 + 円）は 375 の 36px で約 250px < 293px
- 理由: Nielsen heuristic #4 - Consistency and standards（MASTER 6「計算結果は明細パターン」、トップの明細と同じ部品）、#8 - Aesthetic and minimalist design

### S-5 [High] 凡例の折り返しと内訳カードの配置（B-3・B-6）

- 対象: `BreakdownChart.tsx` の外側 `<div>`、`<div className="h-56">`、`<ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">` と各 `<li>`
- Before: 375 で 2 列の凡例が折り返す。768・1440 でドーナツの左右が空き、項目名と金額が約 280px 離れる
- After:
  - props に `income: number` を足す（`SalaryTakeHomeTool` から `input.income` を渡す）
  - 外側: `grid gap-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:items-center sm:gap-8`
  - グラフ: `h-56`（そのまま。sm 以上は 1 列目の 224px 幅に収まる）
  - 凡例: `<ul className="flex flex-col gap-2 text-sm sm:max-w-xs">`、各 `<li className="flex items-baseline justify-between gap-3">`
  - 凡例の数値は金額から「額面に占める割合」に替える: `formatPercent((d.value / income) * 100)`（例「手取り 74.3%」「社会保険料 14.6%」）。
    金額はすぐ上の明細（S-4）にあるため。割合は表示のための割り算で、計算ロジックではない
  - 点: `inline-block size-2.5 shrink-0 rounded-full`（`shrink-0` を足す）。割合の文字は `tabular-nums text-muted-foreground` のまま
- 寸法の確認: 375 は 1 列で幅 293px、1 行「● 社会保険料 … 14.6%」が約 130px で折れない。768・1440 は左にドーナツ 224px、右に凡例 320px
- 理由: rubric 3-9（375 で主要な数値が折れて読みにくい = High）。Material Design - Data visualization（凡例は図のそばに置き、値と項目を近づける）

### S-6 [Medium] ツールチップのダークとグラフのフォーカス（A-1・A-2）

- 対象: `BreakdownChart.tsx` の `<PieChart>`・`<Pie>`・`<Tooltip>`・グラフを包む `<div className="h-56">`
- After:
  - `<div className="h-56" aria-hidden>`（同じ数値は凡例と明細にある）
  - `<PieChart accessibilityLayer={false}>`、`<Pie … rootTabIndex={-1}>`（Recharts 3 の型で両 prop を確認済み）。`aria-hidden` の中に Tab で止まる要素を残さない
  - `<Tooltip formatter={(v) => formatYen(Number(v))} contentStyle={{ borderRadius: "calc(var(--radius) * 0.8)", fontSize: 12, backgroundColor: "var(--popover)", borderColor: "var(--border)", color: "var(--popover-foreground)" }} itemStyle={{ color: "var(--popover-foreground)" }} />`
    （角丸は MASTER 5 のツールチップ = `rounded-md`。色はトークンなのでダークも自動）
- 理由: WCAG 2.2 SC 1.4.3 Contrast (Minimum)（ダークのツールチップ 2.32:1 → `--popover-foreground` 対 `--popover`）、SC 2.4.3 Focus Order（意味のない Tab の停止をなくす）

### S-7 [Medium] 375・768 で年収欄のすぐ下に手取りの要約（B-8）

- 対象: `InputPanel.tsx`（`<SliderField id="income" …>` の直後）、`SalaryTakeHomeTool.tsx`
- Before: 375 で年収を変えても、結果は 1 画面以上下（約 770px 下）
- After: `InputPanel` に任意の prop `summary?: React.ReactNode` を足し、年収の `SliderField` の直後に置く。`SalaryTakeHomeTool` から次を渡す

  ```tsx
  <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted px-3 lg:hidden">
    <span className="text-sm text-muted-foreground">年間手取り（概算）</span>
    <a
      href="#salary-result"
      className="rounded-sm text-base font-bold text-primary tabular-nums focus-ring hover:underline"
    >
      {state === "ok"
        ? formatYen(result.netIncome)
        : state === "empty"
          ? "年収を入力"
          : "計算できません"}
      <span className="sr-only">（結果の明細へ移動）</span>
    </a>
  </div>
  ```

  - lg 以上は結果が横に常に見えるので出さない（`lg:hidden`）
  - 移動先の `#salary-result` は S-4 の主カード。固定ヘッダーの下に隠れないのは既存の `scroll-pt-20`
  - 数字は数えずに確定値を出す（`useCountUp` を使わない。下の結果と同時に読まれても食い違わない）

- 寸法の確認: 375 で年収欄の下端 y≈680、ヒント y≈696、要約 y≈720〜764。最初の画面（812px）に入る。幅 293px に 126px + 約 95px
- 理由: Nielsen heuristic #1 - Visibility of system status（操作した場所で結果の変化が見える）

### S-8 [Low] 導入文「気に／なる企業」（cycle-2 の Low）

- 対象: `page.tsx` の `<p className="mt-2 text-xs text-muted-foreground">` 内の「から、気になる企業の年収で手取りをすぐ試せます。」
- After: `から、<span className="whitespace-nowrap">気になる企業</span>の年収で手取りをすぐ試せます。`（textContent は同一。JSX の改行で空白が入らないよう `{"…"}` で区切る）
- 理由: Nielsen heuristic #8。BudouX が直前のリンクとの境で文節を誤る（PR 2 の S-11 と同じ型）

### S-2b [Medium] リセットでエラー表示を消す（S-2 の付記）

- 対象: `SalaryTakeHomeTool.tsx` の「リセット」ボタン
- 問題: 不正な文字を残したまま、直前の有効な値が既定値と同じ（500 万）ときにリセットすると、`value` が変わらず `draft` が残る
- After: `const [resetKey, setResetKey] = useState(0)`。ボタンは `onClick={() => { setInput(DEFAULT_INPUT); setResetKey((k) => k + 1); }}`、`<InputPanel key={resetKey} …>`

### S-9 撮影状態の追加（`e2e/capture-targets.ts`）

`tool-salary-take-home` の `states` を次にする（クエリは共有リンクと同じ形式。`inc` 以外は既定値で復元される）。

```ts
{ name: "input", segments: 2, act: (page) => page.locator("#income").focus() },
{ name: "result", act: (page) => typeIncome(page, "8000000") },
// エラー: 数値でない文字を入力したとき（欄の下にエラー文、計算は直前の値のまま）
{ name: "error", segments: 2, act: (page) => typeIncome(page, "abc") },
// エラー: 上限（3,000 万円）を超えたとき
{ name: "error-range", segments: 2, act: (page) => typeIncome(page, "40000000") },
// 年収 0 円: 結果の代わりに入力の案内
{ name: "zero", query: "inc=0", segments: 2 },
// 社会保険料の下限で手取りが負になる年収: 計算できない理由を表示
{ name: "below-floor", query: "inc=100000", segments: 2 },
{ name: "dark", dark: true, segments: 2 },
```

`zero` と `below-floor` はダークでも 1 回見る（cycle-1 は手で切り替え。常設は不要）。

---

## 3. MASTER.md への追記（C がそのまま貼る）

4 章「文字」の「数字:」の行の次:

```markdown
- 48px 以上の結果の数字では「円」を数字の約 0.6 倍にする（`text-6xl` の数字に `text-4xl`、`text-4xl` に `text-2xl`）。それより小さい数字は同じ大きさのまま。
```

6 章「部品」の「入力欄・ラジオ・スイッチ:」の行の次:

```markdown
- 入力のエラー: 黙って値を置き換えない。欄の直下に `text-sm font-medium text-destructive` の文と lucide `CircleAlert`（16px、`aria-hidden`）。
  欄に `aria-invalid` と `aria-describedby`（エラー文 → ヒントの順）。器は `aria-live="polite"` で常に置く。blur で初めて出し、直ったらすぐ消す。
  文は「何が違うか → どう直すか → 計算に何を使っているか」の順（`components/common/SliderField.tsx`）。
```

---

## 4. 実装の順番（コミットを分ける）

1. **S-2 + テスト**（`SliderField` のエラー）→ `pnpm test` で 4 件。他ツールの `pnpm test` も通ること
2. **S-3**（`groupDigits`）+ テストに「blur 後 `8,000,000`」を 1 件追加
3. **S-4 + S-1**（明細と 3 つの状態。同じ `ResultPanel` を触るので 1 コミット）+ **S-2b**（リセットの `key`）
4. **S-5 + S-6**（`BreakdownChart`）
5. **S-7**（375 の要約）
6. **S-8**（導入文）、**3 章**（MASTER）、**S-9**（撮影状態）
7. `pnpm typecheck` `pnpm lint` `pnpm format:check` `pnpm test` → `pnpm build` → `UI_TARGET=tool-salary-take-home UI_CYCLE=1 pnpm ui:capture`

視覚回帰は `tool-salary-take-home` の結果まわりに差分が出る（明細・内訳・375 の要約・導入文）。home と他ツールに差分が出たら退行なので差し戻す。
期待画像の更新はユーザーの承認後。

## 5. 受け入れ条件

### 375

- 初期表示（500 万）: 年収欄が「5,000,000」、その下に「年間手取り（概算） 3,939,652円」の要約（高さ 44px）が最初の画面に入る
- result（800 万）: 主カードに「5,945,136円」（「円」は 24px）と朱の二重下線、その下に明細 4 行「額面年収 8,000,000円」「社会保険料 −1,164,964円」「所得税 −434,400円」「住民税 −455,500円」、
  給与所得の補足 1 行。4 枚のカードはない
- 内訳: 凡例が 1 列 4 行で、どの行も折り返さない（「社会保険料 14.6%」）
- error（"abc"）: 欄に「abc」が残り、枠が赤、欄の下に「数字で入力してください。…計算には直前の値（500万円）を使っています。」。結果は 3,939,652円 のまま
- error-range（"40000000"）: 「0〜30,000,000円の範囲で入力してください。…」。結果は 3,939,652円 のまま
- zero（`?inc=0`）: 主カードに案内文だけ。明細・数字・「−」がない。要約は「年収を入力」。X でシェアのボタンがない
- below-floor（`?inc=100000`）: 「手取りを計算できない年収です」と理由の文（年収100,000円・年132,202円）、明細 4 行。負の数字はどこにもない
- 導入文で「気になる企業」が 1 行の中にある
- 横スクロールなし（ライト・ダーク）

### 768

- 要約が年収欄の下に出る。内訳カードで左にドーナツ（224px）、右に凡例（最大 320px）が縦の中央でそろう
- 主カードの内幅は約 654px、明細は 576px で中央。リーダーが項目と金額をつなぐ

### 1440

- 要約は出ない。主カードの明細は 576px で中央、上の数字（「円」36px）の中心と明細の中心がそろう
- 内訳カードのドーナツの左右に 200px を超える空白がない
- 入力カードの `lg:sticky` は今と同じ

### ダーク

- 明細・エラー文・要約・凡例の文字がトークンの色（エラー文 6.08:1）。ツールチップの背景が `--popover`（墨）で文字が読める
- 朱の二重下線が見える（`--highlight` のダーク値）

### キーボード（ライト・ダーク。3 幅のどれか 1 つでよい）

- 年収欄に "abc" → Tab で次へ移ると、エラー文が読み上げられる（`aria-live`）。Shift+Tab で戻ると、欄の説明としてエラー文 → ヒントの順に読まれる
- 正しい数を打つとエラー文と赤枠が消え、結果がすぐ変わる
- Tab 順: リセット → 年収のつまみ → 年収欄 → （lg 未満）要約のリンク → 都道府県 → …（要約のリンクが増える以外は今と同じ）。ドーナツで止まらない
- 要約のリンクで Enter → 主カードへ移り、固定ヘッダーに隠れない。リンクには 2px の藍の線が隙間 2px で見える
- エラーが出た状態でリセット → 欄が「5,000,000」、エラー文・赤枠が消える

### 共通

- `pnpm test:a11y` の違反が基準（`e2e/a11y-baseline.json` の `pc:/sp:tool-salary-take-home` は `{}`）から増えない
- `git diff` で `lib/calculators/`・`lib/parse.ts`・`lib/format.ts`・`lib/companies/` に差分がない。`page.tsx` の `metadata`・JSON-LD・見出しの文言と順序・`faqs` が同一
- 共有リンク: `?inc=8000000&o40=0&sp=0&dep=0&pref=tokyo` を開くと 800 万の結果、操作後の URL の形式が今と同じ（`inc` は数値のみ、カンマなし）
- 他ツール（例: `/tools/furusato-tax`・`/tools/mortgage`）で欄に "abc" を打つとエラー文が出て、値は直前のまま。有効な値の操作は今と同じ

---

## 6. 理由の出典のまとめ

| ID  | 出典                                             |
| --- | ------------------------------------------------ |
| S-1 | rubric 1（Critical）、Nielsen #9                 |
| S-2 | WCAG 2.2 SC 3.3.1、rubric 1（High の例）         |
| S-3 | Nielsen #5                                       |
| S-4 | Nielsen #4（MASTER 6 の明細）、#8                |
| S-5 | rubric 3-9、Material Design - Data visualization |
| S-6 | WCAG 2.2 SC 1.4.3、SC 2.4.3                      |
| S-7 | Nielsen #1                                       |
| S-8 | Nielsen #8                                       |

## 7. 見送ったもの

| 項目                                                     | 理由                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 年収の下限を上げる（`INCOME_MIN` を 0 → 例 100 万）      | `lib/calculators/salary-take-home/schema.ts` の変更で制約 1 に触れる。`decodeInputFromParams` の丸めが変わり、`inc=0` などの共有リンクの結果も変わる（制約 3）。S-1 で表示側の誤りは解消するので不要。どうしても入れるなら選択肢は (a) schema を変える別 PR（ロジック担当の判断）、(b) UI 側だけ `SliderField` に `min={1_000_000}` を渡す（URL の 0 は S-1 の `empty` で表示、ただしスライダーと欄の下限が URL とずれる）。推奨はどちらも採らない |
| 社会保険の加入要件（週 20 時間・106 万円など）を文に書く | 2025 年の改正で要件が段階的に変わるため、年度の確認なしに書くと誤りになる。S-1 の文は「下限があり、上回る」という計算結果の事実だけにした                                                                                                                                                                                                                                                                                                          |
| 計算結果の更新を `aria-live` で読み上げる                | スライダーを動かすたびに読み上げが続く。要約（S-7）と明細は Tab で届く。読み上げの間引きは全ツール共通の設計が要るので別 PR                                                                                                                                                                                                                                                                                                                        |
| スライダーの `aria-valuetext`（「800万円」と読ませる）   | Base UI では `getAriaValueText` が `SliderThumb` にあり、`components/ui/slider.tsx` の変更になる。共通部品の PR で                                                                                                                                                                                                                                                                                                                                 |
| `chart-5`（住民税の鼠色）がライトで card に 2.67:1       | 凡例・明細に数値があり色だけに頼っていない（WCAG 1.4.11 の例外内）。トークンの変更は全グラフに及ぶので、グラフの PR で                                                                                                                                                                                                                                                                                                                             |
| 他ツールの欄にも桁区切り（`groupDigits`）                | 11 ツールの静止画が変わる。各ツールの PR で 1 行ずつ有効にする                                                                                                                                                                                                                                                                                                                                                                                     |
| 「500万」のような万単位の入力を受け付ける                | `lib/parse.ts` の仕様変更で全ツールに及ぶ。エラー文は「数字で」と案内するだけにした                                                                                                                                                                                                                                                                                                                                                                |
| `design-system/maneden/pages/tool-salary-take-home.md`   | このツール固有の上書き値がない（すべて MASTER の値と 3 章の追記で書けた）ため作らない                                                                                                                                                                                                                                                                                                                                                              |

## 8. 後続 PR に送るもの

- 各ツールの PR: 金額の欄に `groupDigits` を渡す（furusato-tax・bonus-take-home・gift-tax・mortgage など金額の SliderField）。結果を S-4 と同じ明細にそろえる
- 共通部品の PR: `components/ui/slider.tsx` に `getAriaValueText` を通し、`SliderField` から `format(value)` を渡す
- グラフの PR: `chart-5` のライトの明度を下げて card 上 3:1 以上にする（ダークも同時に確認）。他ツールのツールチップも S-6 と同じ `contentStyle` に
