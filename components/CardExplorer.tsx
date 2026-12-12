"use client";
import { useState } from "react";
import {
  Pencil,
  SlidersHorizontal,
  Plus,
  Check,
  ChevronRight,
  X,
} from "lucide-react";
import type {
  CardChoice,
  ChoiceMode,
  DiscoveryInput,
  DiscoveryResult,
} from "@/lib/discovery-types";
import { Header } from "./Header";
import { Sheet } from "./Sheet";
import {
  CardChoiceDetails,
  Comparison,
  Art,
  money,
  percent,
  won,
} from "./CardDetails";
import { SpendingEditor } from "./SpendingEditor";
export { CardChoiceDetails } from "./CardDetails";

const modes: Record<ChoiceMode, string> = {
  benefit: "내 소비 기준",
  year: "1년 평균",
  maximum: "최대 피킹률 예시",
  easy: "무실적·무한도",
};
const defaults = { type: "all", issuer: "all", fee: 1000000 };
type Panel = "edit" | "filter" | "detail" | "select" | "compare" | null;
type Props = {
  initial: DiscoveryResult;
  campaign?: boolean;
  personal?: boolean;
  compare?: boolean;
};

function Campaign({ edit }: { edit: () => void }) {
  return (
    <section className="campaign">
      <picture>
        <source media="(max-width: 600px)" srcSet="/brand/wallet-mobile.webp" />
        <img
          src="/brand/campaign.webp"
          alt="아보카도 캐릭터 참을 단 아보카드 가죽 카드 지갑"
          fetchPriority="high"
          width="1860"
          height="845"
        />
      </picture>
      <div className="message">
        <p>카드 광고보다 솔직하게</p>
        <h1>아는 만큼 보이는 카드</h1>
        <button className="under" onClick={edit}>
          내 소비로 피킹률 계산하기
        </button>
      </div>
    </section>
  );
}
function matches(card: CardChoice, f: typeof defaults, mode: ChoiceMode) {
  return (
    (f.type === "all" || card.cardType === f.type) &&
    (f.issuer === "all" || card.issuer === f.issuer) &&
    (mode === "maximum" ? card.maxFee : card.annualFee) <= f.fee &&
    (mode !== "easy" || card.simple)
  );
}
function Filters({
  cards,
  mode,
  initial,
  close,
  apply,
}: {
  cards: CardChoice[];
  mode: ChoiceMode;
  initial: typeof defaults;
  close: () => void;
  apply: (f: typeof defaults) => void;
}) {
  const [value, set] = useState(initial);
  const count = cards.filter((c) => matches(c, value, mode)).length;
  return (
    <Sheet
      title="필터"
      onClose={close}
      footer={
        <div className="actions">
          <button className="under" onClick={() => set(defaults)}>
            초기화
          </button>
          <button className="primary-action" onClick={() => apply(value)}>
            카드 {count}개 보기
          </button>
        </div>
      }
    >
      <div className="filters">
        <label>
          카드 종류
          <select
            value={value.type}
            onChange={(e) => set({ ...value, type: e.target.value })}
          >
            <option value="all">전체</option>
            <option value="credit">신용카드</option>
            <option value="check">체크카드</option>
          </select>
        </label>
        <label>
          카드사
          <select
            value={value.issuer}
            onChange={(e) => set({ ...value, issuer: e.target.value })}
          >
            <option value="all">전체</option>
            {[...new Set(cards.map((c) => c.issuer))].sort().map((issuer) => (
              <option key={issuer}>{issuer}</option>
            ))}
          </select>
        </label>
        <label>
          연회비
          <select
            value={value.fee}
            onChange={(e) => set({ ...value, fee: Number(e.target.value) })}
          >
            <option value={defaults.fee}>전체</option>
            {[0, 10000, 15000, 20000].map((fee) => (
              <option key={fee} value={fee}>
                {fee ? money(fee) + " 이하" : "없음"}
              </option>
            ))}
          </select>
        </label>
      </div>
    </Sheet>
  );
}

function explanation(c: CardChoice, max: boolean) {
  if (max)
    return (
      "월 " +
      money(c.maximumSpend) +
      " · " +
      (c.example.prepay
        ? "즉시결제"
        : c.maximumAllocation
            .slice(0, 2)
            .map((a) => a.label)
            .join(" · "))
    );
  const applied = c.benefits
    .filter((b) => b.saving > 0)
    .sort((a, b) => b.saving - a.saving);
  if (!applied.length)
    return c.previousGap
      ? "전월실적 " + won(c.previousGap) + " 부족"
      : "해당하는 혜택 없음";
  return (
    applied
      .slice(0, 2)
      .map(
        (b) => b.label + " " + (b.rate.includes("/") ? won(b.saving) : b.rate),
      )
      .join(" · ") + (applied.length > 2 ? " 외" : "")
  );
}

export function CardExplorer({ initial, campaign, personal, compare }: Props) {
  const [result, setResult] = useState(initial);
  const [panel, setPanel] = useState<Panel>(
    personal ? "edit" : compare ? "select" : null,
  );
  const [mode, setMode] = useState<ChoiceMode>("benefit");
  const [filter, setFilter] = useState(defaults);
  const [chosen, choose] = useState<string[]>([]);
  const [detail, show] = useState<CardChoice>();
  const [draft, setDraft] = useState<DiscoveryInput>(initial.input);
  const [changed, setChanged] = useState(false);
  const { input, cards } = result;
  const max = mode === "maximum";
  const year = mode === "year";
  const [includeLoss, setIncludeLoss] = useState(false);
  const netFor = (c: CardChoice) =>
    max ? c.maximumBenefit : year ? c.annualBenefit / 12 : c.netBenefit;
  const rateFor = (c: CardChoice) =>
    max ? c.maximumRate : year ? c.annualRate : c.pickingRate;
  const rows = cards.filter((c) => matches(c, filter, mode));
  if (max)
    rows.sort((a, b) => b.maximumRate - a.maximumRate || a.maxFee - b.maxFee);
  if (year) rows.sort((a, b) => b.annualRate - a.annualRate);
  const positive = rows.filter((c) => netFor(c) > 0);
  const visible = includeLoss || !positive.length ? rows : positive;
  const selected = cards.filter((c) => chosen.includes(c.slug));
  const active = Object.keys(defaults).filter(
    (k) =>
      filter[k as keyof typeof defaults] !==
      defaults[k as keyof typeof defaults],
  ).length;
  const close = () => setPanel(null);
  const edit = (data = input) => {
    setDraft(data);
    setPanel("edit");
  };
  const compareCards = () => setPanel(chosen.length > 1 ? "compare" : "select");
  const toggle = (id: string) =>
    choose((items) =>
      items.includes(id)
        ? items.filter((s) => s !== id)
        : items.length < 3
          ? [...items, id]
          : items,
    );
  function jump(m: ChoiceMode) {
    setMode(m);
    requestAnimationFrame(() =>
      document.getElementById("find")?.scrollIntoView({ block: "start" }),
    );
  }
  function apply(data: DiscoveryResult) {
    setResult(data);
    setChanged(true);
    close();
    setIncludeLoss(false);
    jump(year ? "year" : "benefit");
  }
  const Title = campaign ? "h2" : "h1";
  const spendLabel =
    "월 " +
    money(input.total) +
    (input.expenses.length
      ? " · 소비처 " + input.expenses.length + "건"
      : " · 국내 일반 결제") +
    (input.previous ? " · 전월 별도" : "");
  return (
    <>
      <Header
        campaign={campaign}
        edit={() => edit()}
        compare={compareCards}
        selected={chosen.length}
        ranking={jump}
      />
      <main id="main">
        {campaign && <Campaign edit={() => edit()} />}
        <section id="find" className="ranking" aria-label="피킹률 순위">
          <div className="intro">
            <Title>카드 피킹률 순위</Title>
            <p>
              {max
                ? "카드별로 유리한 소비 예시입니다. 월 사용액과 조건이 다릅니다."
                : year
                  ? "같은 소비를 12개월 반복할 때 실적 변동과 연회비를 반영합니다."
                  : "월 순혜택은 할인·적립에서 연회비의 1/12을 뺀 금액입니다."}
            </p>
            {!max && (
              <button className="budget" onClick={() => edit()}>
                {!changed && "예시 · "}
                {spendLabel}
                <Pencil size={15} />
              </button>
            )}
          </div>
          <div className="tools">
            <div role="group" aria-label="순위 기준">
              {(Object.keys(modes) as ChoiceMode[]).map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  aria-label={modes[m]}
                  onClick={() => {
                    setMode(m);
                    setIncludeLoss(false);
                  }}
                >
                  <span className="full-label">{modes[m]}</span>
                  <span className="compact-label">
                    {
                      {
                        benefit: "내 소비",
                        year: "1년 평균",
                        maximum: "최대 예시",
                        easy: "무실적·무한도",
                      }[m]
                    }
                  </span>
                </button>
              ))}
            </div>
            <button
              className="filter-button"
              aria-label="필터"
              onClick={() => setPanel("filter")}
            >
              <SlidersHorizontal size={17} />
              <span>필터</span>
              {active > 0 && <b>{active}</b>}
            </button>
          </div>
          {active > 0 && (
            <div className="bar applied">
              {[
                filter.type === "credit"
                  ? "신용"
                  : filter.type === "check"
                    ? "체크"
                    : "",
                filter.issuer === "all" ? "" : filter.issuer,
                filter.fee === defaults.fee
                  ? ""
                  : "연회비 " + money(filter.fee) + " 이하",
              ]
                .filter(Boolean)
                .join(" · ")}
              <button className="under" onClick={() => setFilter(defaults)}>
                초기화
              </button>
            </div>
          )}
          <p role="status" className="sr-only">
            {modes[mode]} {visible.length}개 {rows[0]?.name}{" "}
            {rows[0] && percent(rateFor(rows[0]))}
          </p>
          <ol className="ranking-list">
            {visible.map((c, i) => {
              const checked = chosen.includes(c.slug);
              const net = netFor(c);
              return (
                <li key={c.slug} className="rank-item">
                  <button
                    className="rank-row"
                    onClick={() => {
                      show(c);
                      setPanel("detail");
                    }}
                  >
                    <span className="rank-number">{i + 1}</span>
                    <Art card={c} />
                    <span className="product">
                      <span className="caption">
                        {c.issuer} · {c.cardType === "credit" ? "신용" : "체크"}
                        {c.minimumSpend
                          ? " · 전월 " + money(c.minimumSpend)
                          : " · 무실적"}
                      </span>
                      <strong>{c.name}</strong>
                      <span className="reason">
                        {year
                          ? "연 순혜택 " + won(c.annualBenefit)
                          : explanation(c, max)}
                      </span>
                    </span>
                    <span className={"return" + (net < 0 ? " deficit" : "")}>
                      <strong>{percent(rateFor(c))}</strong>
                      <span>
                        {year ? "월평균 " : "월 "}
                        {won(net)}
                      </span>
                    </span>
                    <ChevronRight className="chevron" size={18} />
                  </button>
                  <button
                    className="add icon"
                    aria-pressed={checked}
                    disabled={!checked && chosen.length >= 3}
                    aria-label={c.name + " 비교 " + (checked ? "삭제" : "추가")}
                    title={checked ? "비교에서 삭제" : "비교에 추가"}
                    onClick={() => toggle(c.slug)}
                  >
                    {checked ? <Check size={19} /> : <Plus size={19} />}
                  </button>
                </li>
              );
            })}
          </ol>
          {positive.length > 0 && rows.length > positive.length && (
            <button
              className="loss-toggle"
              aria-expanded={includeLoss}
              onClick={() => setIncludeLoss((v) => !v)}
            >
              순혜택이 없는 카드 {rows.length - positive.length}개{" "}
              {includeLoss ? "접기" : "보기"}
            </button>
          )}
          {!rows.length && (
            <div className="empty">
              <p>조건에 맞는 카드가 없습니다.</p>
              <button className="under" onClick={() => setFilter(defaults)}>
                필터 초기화
              </button>
            </div>
          )}
          <p className="caption fine">
            예상 순혜택은 연회비를 월 단위로 차감한 금액입니다. 실제 혜택은
            카드사의 승인 내역에 따라 달라질 수 있습니다.
          </p>
        </section>
      </main>
      {chosen.length > 0 && (
        <div className="tray">
          <button onClick={compareCards}>
            선택한 카드 비교 ({chosen.length}/3)
          </button>
          <button aria-label="비교 선택 해제" onClick={() => choose([])}>
            <X size={18} />
          </button>
        </div>
      )}
      {panel === "edit" && (
        <SpendingEditor initial={draft} close={close} apply={apply} />
      )}
      {panel === "filter" && (
        <Filters
          cards={cards}
          initial={filter}
          mode={mode}
          close={close}
          apply={(v) => {
            setFilter(v);
            close();
          }}
        />
      )}
      {panel === "detail" && detail && (
        <Sheet
          onClose={close}
          title="카드 상세"
          footer={
            <div className="actions">
              <button
                className="under"
                disabled={chosen.length >= 3 && !chosen.includes(detail.slug)}
                onClick={() => {
                  toggle(detail.slug);
                  close();
                }}
              >
                {chosen.includes(detail.slug) ? "비교에서 삭제" : "비교에 추가"}
              </button>
              <button
                className="primary-action"
                onClick={() => edit(max ? detail.example : input)}
              >
                {max ? "이 예시로 비교하기" : "내 소비 수정"}
              </button>
            </div>
          }
        >
          <CardChoiceDetails card={detail} maximum={max} year={year} />
        </Sheet>
      )}
      {panel === "select" && (
        <Sheet
          onClose={close}
          title="비교할 카드 선택"
          footer={
            <button
              disabled={chosen.length < 2}
              className="primary-action"
              onClick={compareCards}
            >
              {chosen.length} / 3 · 비교하기
            </button>
          }
        >
          <p className="caption">
            두 장 또는 세 장을 같은 소비 기준으로 비교합니다.
          </p>
          {cards.map((c) => (
            <label className="pick" key={c.slug}>
              <Art card={c} />
              {c.name}
              <input
                type="checkbox"
                disabled={!chosen.includes(c.slug) && chosen.length >= 3}
                checked={chosen.includes(c.slug)}
                onChange={() => toggle(c.slug)}
              />
            </label>
          ))}
        </Sheet>
      )}
      {panel === "compare" && (
        <Sheet
          onClose={close}
          title="카드 비교"
          side="wide"
          footer={
            <div className="actions">
              <button className="under" onClick={() => setPanel("select")}>
                선택 변경
              </button>
              <button className="primary-action" onClick={() => edit()}>
                내 소비 수정
              </button>
            </div>
          }
        >
          <Comparison cards={selected} />
        </Sheet>
      )}
    </>
  );
}
