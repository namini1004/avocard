"use client";
import { useState, useEffect, useRef } from "react";
import { Plus, X } from "lucide-react";
import {
  expenseOptions,
  initialDiscovery,
  type DiscoveryInput,
  type Expense,
  type Month,
  type DiscoveryResult,
} from "@/lib/discovery-types";
import { readMonth } from "@/lib/transactions";
import { Sheet } from "./Sheet";

const fmt = (n: number) => n.toLocaleString("ko-KR");
const presets = [30, 40, 50, 70, 100, 120];

function Amount({
  amount,
  onChange,
  label,
}: {
  amount: number;
  onChange: (n: number) => void;
  label: string;
}) {
  return (
    <label className="currency">
      <input
        aria-label={label}
        inputMode="numeric"
        placeholder="0"
        value={amount ? fmt(amount) : ""}
        onFocus={(e) => e.target.select()}
        onChange={(e) =>
          onChange(Number(e.target.value.replace(/[^0-9]/g, "").slice(0, 9)))
        }
      />
      <span>원</span>
    </label>
  );
}
function MonthEditor({
  month,
  set,
  previous = false,
}: {
  month: Month;
  set: (m: Month) => void;
  previous?: boolean;
}) {
  const { expenses, total } = month;
  const newest = useRef<HTMLFieldSetElement>(null);
  const lastCount = useRef(expenses.length);
  useEffect(() => {
    if (expenses.length > lastCount.current) {
      newest.current?.scrollIntoView({ block: "nearest" });
    }
    lastCount.current = expenses.length;
  }, [expenses.length]);
  const left = total - expenses.reduce((sum, e) => sum + e.amount, 0);
  const title = previous ? "전월 사용액" : "월 카드 사용액";
  function add(option: (typeof expenseOptions)[number]) {
    set({
      total,
      expenses: [
        ...expenses,
        {
          category: option.category,
          amount: 0,
          merchant: option.merchants[0],
          count: 1,
          night: false,
          weekend: false,
          autopay: false,
        },
      ],
    });
  }
  return (
    <section className="month">
      <h3>{title}</h3>
      <Amount
        label={title}
        amount={total}
        onChange={(n) => set({ expenses, total: n })}
      />
      <div className="presets">
        {presets.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => set({ expenses, total: n * 10000 })}
            aria-pressed={n * 10000 === total}
          >
            {n}만
          </button>
        ))}
      </div>
      <h3>자주 쓰는 곳</h3>
      <p className="caption">
        남은 금액에는 국내 일반 결제의 기본 혜택만 적용합니다. 결제 횟수만큼
        금액을 균등하게 나누고, 서로 다른 날에 쓴 것으로 봅니다.
      </p>
      <div className="categories">
        {expenseOptions.map((opt) => (
          <button
            type="button"
            key={opt.category}
            disabled={expenses.length >= 36}
            onClick={() => add(opt)}
          >
            <Plus size={14} />
            {opt.label}
          </button>
        ))}
      </div>
      {expenses.map((e, i) => {
        const opt = expenseOptions.find((o) => o.category === e.category)!;
        const update = (data: Partial<Expense>) =>
          set({
            total,
            expenses: expenses.map((item, j) =>
              i === j ? { ...item, ...data } : item,
            ),
          });
        const has = (...cats: string[]) => cats.includes(e.category);
        return (
          <fieldset
            className="expense"
            key={e.category + i}
            ref={i === expenses.length - 1 ? newest : undefined}
          >
            <div className="bar">
              <strong>{opt.label}</strong>
              <button
                type="button"
                aria-label={opt.label + " 삭제"}
                onClick={() =>
                  set({ total, expenses: expenses.filter((_, j) => i !== j) })
                }
              >
                <X size={18} />
              </button>
            </div>
            <div className="entry">
              <select
                aria-label={opt.label + " 가맹점"}
                value={e.merchant}
                onChange={(ev) => update({ merchant: ev.target.value })}
              >
                {opt.merchants.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <Amount
                label={opt.label + " 금액"}
                amount={e.amount}
                onChange={(amount) => update({ amount })}
              />
              <label className="currency">
                <input
                  aria-label={opt.label + " 횟수"}
                  inputMode="numeric"
                  value={e.count || ""}
                  onFocus={(ev) => ev.target.select()}
                  onChange={(ev) =>
                    update({
                      count: Number(
                        ev.target.value.replace(/[^0-9]/g, "").slice(0, 2),
                      ),
                    })
                  }
                />
                <span>회</span>
              </label>
            </div>
            <div className="qualifiers">
              {has(
                "coffee",
                "convenience",
                "taxi",
                "dining",
                "shopping",
                "medical",
                "delivery",
              ) && (
                <select
                  aria-label={opt.label + " 결제 시간"}
                  value={e.time ?? ""}
                  onChange={(ev) =>
                    update({ time: ev.target.value as Expense["time"] })
                  }
                >
                  <option value="">시간 미지정</option>
                  <option value="morning">07~09시</option>
                  <option value="day">09~15시</option>
                  <option value="lunch">점심 11~14시</option>
                  <option value="afternoon">15~18시</option>
                  <option value="evening">18~21시</option>
                  <option value="late">21~22시</option>
                  <option value="night">22~07시</option>
                </select>
              )}
              {has("fuel", "mart") && (
                <label>
                  <input
                    type="checkbox"
                    checked={e.weekend}
                    onChange={(ev) => update({ weekend: ev.target.checked })}
                  />
                  주말 결제
                </label>
              )}
              {has("coffee", "convenience") && (
                <label>
                  <input
                    type="checkbox"
                    checked={!!e.direct}
                    onChange={(ev) => update({ direct: ev.target.checked })}
                  />
                  매장 직접 결제
                </label>
              )}
              {(has("telecom", "ott") ||
                ["아파트관리비", "전기", "도시가스"].includes(e.merchant)) && (
                <label>
                  <input
                    type="checkbox"
                    checked={e.autopay}
                    onChange={(ev) => update({ autopay: ev.target.checked })}
                  />
                  공식 채널 자동납부
                </label>
              )}
              {has("travel") && (
                <label>
                  <input
                    type="checkbox"
                    checked={!!e.usd10}
                    onChange={(ev) => update({ usd10: ev.target.checked })}
                  />
                  건당 미화 10달러 이상
                </label>
              )}
            </div>
          </fieldset>
        );
      })}
      <div className={"bar balance" + (left < 0 ? " warning" : "")}>
        <span>{left < 0 ? "월 사용액 초과" : "일반 국내 결제"}</span>
        <strong>{fmt(Math.abs(left))}원</strong>
      </div>
    </section>
  );
}

export function SpendingEditor({
  initial,
  close,
  apply,
}: {
  initial: DiscoveryInput;
  close: () => void;
  apply: (result: DiscoveryResult) => void;
}) {
  const [month, setMonth] = useState<Month>({
    total: initial.total,
    expenses: initial.expenses,
  });
  const [prior, setPrior] = useState(initial.previous);
  const [prepay, setPrepay] = useState(!!initial.prepay);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  async function submit() {
    if (pending) return;
    try {
      const data = {
        ...initialDiscovery,
        ...readMonth(month),
        previous: prior && readMonth(prior, true),
        prepay,
      };
      if (
        [...(data.previous?.expenses ?? []), ...data.expenses].some(
          (e) => !e.amount,
        )
      )
        throw new Error(
          "추가한 소비처의 금액을 입력하거나 항목을 삭제해주세요.",
        );
      setPending(true);
      request.current = new AbortController();
      const response = await fetch("/api/discovery", {
        method: "POST",
        signal: request.current.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("금액과 결제 조건을 확인해주세요.");
      apply(await response.json());
    } catch (e) {
      setError(
        e instanceof Error && !(e instanceof TypeError)
          ? e.message
          : "연결이 원활하지 않습니다. 다시 시도해주세요.",
      );
      setPending(false);
    }
  }
  return (
    <Sheet
      title="내 소비 입력"
      onClose={close}
      footer={
        <>
          {error && (
            <p role="alert" className="warning">
              {error}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              className="under"
              onClick={() => {
                setMonth({ total: initialDiscovery.total, expenses: [] });
                setPrior(undefined);
                setPrepay(false);
                setError("");
              }}
            >
              초기화
            </button>
            <button
              form="expenses"
              type="submit"
              className="primary-action"
              disabled={pending}
            >
              {pending ? "계산 중" : "피킹률 순위 보기"}
            </button>
          </div>
        </>
      }
    >
      <form
        id="expenses"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        onChange={() => setError("")}
      >
        <MonthEditor month={month} set={setMonth} />
        <label className="checkline">
          <input
            type="checkbox"
            checked={prepay}
            onChange={(e) => setPrepay(e.target.checked)}
          />
          모든 일시불 건 5영업일 내 즉시결제 (London)
        </label>
        <label className="checkline">
          <input
            type="checkbox"
            checked={!!prior}
            onChange={(e) => setPrior(e.target.checked ? month : undefined)}
          />
          전월 사용 내역 따로 입력
        </label>
        {prior ? (
          <MonthEditor month={prior} previous set={setPrior} />
        ) : (
          <p className="caption">
            전월에도 같은 금액을 같은 곳에서 쓴 것으로 계산합니다.
          </p>
        )}
      </form>
    </Sheet>
  );
}
