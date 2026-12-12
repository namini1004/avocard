import { ArrowUpRight, Plus } from "lucide-react";
import type { CardChoice } from "@/lib/discovery-types";
import Image from "next/image";

export const won = (n: number) => Math.round(n).toLocaleString("ko-KR") + "원";
export const money = (n: number) =>
  n && n % 10000 === 0 ? (n / 10000).toLocaleString("ko-KR") + "만원" : won(n);
export const percent = (n: number) =>
  (Math.abs(n) < 0.005 ? 0 : n).toFixed(2) + "%";

export function Art({ card }: { card: CardChoice }) {
  const rotate =
    card.slug.startsWith("shinhan-") && card.slug !== "shinhan-change";
  return (
    <span className={"plate" + (rotate ? " rotate" : "")}>
      <Image
        alt=""
        unoptimized
        src={"/cards/" + card.slug + ".webp"}
        width={300}
        height={300}
      />
    </span>
  );
}

function Pair({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={"bar pair" + (highlight ? " emphasis" : "")}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
export function CardChoiceDetails({
  card: c,
  maximum = false,
  year = false,
}: {
  card: CardChoice;
  maximum?: boolean;
  year?: boolean;
}) {
  const fee = maximum ? c.maxFee : c.annualFee;
  const spend = maximum ? c.maximumSpend : c.totalSpend;
  const net = maximum ? c.maximumBenefit : c.netBenefit;
  const rate = maximum ? c.maximumRate : c.pickingRate;
  const prior = maximum ? c.maxQualified : c.previousSpend;
  const bonus = maximum ? c.maxBonus : c.bonus;
  const matched = maximum
    ? c.maxBenefits
    : c.benefits.filter((b) => b.saving > 0);
  return (
    <article className="detail">
      <div className="showcase">
        <Art card={c} />
      </div>
      <div className="identity">
        <p className="caption">
          {c.issuer} · {c.cardType === "credit" ? "신용" : "체크"}카드
        </p>
        <h2>{c.name}</h2>
        <p>{c.summary}</p>
      </div>
      <div className="detail-rate">
        <span>
          {maximum
            ? "최대 피킹률 예시"
            : year
              ? "1년 평균 피킹률"
              : "예상 피킹률"}
        </span>
        <strong>{percent(year ? c.annualRate : rate)}</strong>
      </div>
      <dl>
        <Pair label="월 사용액" value={won(spend)} />
        {matched.map((b) => (
          <Pair key={b.label} label={b.label} value={won(b.saving)} />
        ))}
        <Pair
          label="할인·적립 합계"
          value={won(maximum ? c.maxGross : c.grossBenefit)}
        />
        <Pair label={"연회비 " + won(fee) + " ÷ 12"} value={won(-fee / 12)} />
        <Pair
          label={year ? "이번 달 순혜택" : "월 순혜택"}
          value={won(net)}
          highlight={!year}
        />
        {year && <Pair label="이번 달 피킹률" value={percent(rate)} />}
        <Pair
          label="이 소비를 유지한 1년 순혜택"
          value={won(maximum ? net * 12 : c.annualBenefit)}
        />
        {!maximum && (
          <Pair
            label={year ? "월평균 순혜택" : "1년 평균 피킹률"}
            value={year ? won(c.annualBenefit / 12) : percent(c.annualRate)}
            highlight={year}
          />
        )}
      </dl>
      {net < 0 && (
        <p className="warning">
          이달 혜택보다 연회비 부담이 {won(-net)} 더 큽니다.
        </p>
      )}
      {maximum ? (
        <>
          <h3>혜택을 받는 소비 예시</h3>
          <dl>
            {c.maximumAllocation.map((a) => (
              <Pair key={a.label} label={a.label} value={won(a.amount)} />
            ))}
          </dl>
          {c.example.prepay && (
            <p>일시불 이용 후 5영업일 안에 즉시결제한 경우입니다.</p>
          )}
          <p className="caption">
            예시의 가맹점과 결제 조건을 바꿔 내 소비로 비교할 수 있습니다.
          </p>
        </>
      ) : (
        c.comparisonDelta !== null &&
        !c.simple && (
          <p className="caption">
            {Math.abs(c.comparisonDelta) < 0.5
              ? "전체 무실적·무한도 1위와 월 순혜택이 같습니다."
              : "전체 무실적·무한도 1위보다 월 순혜택이 " +
                won(Math.abs(c.comparisonDelta)) +
                (c.comparisonDelta > 0 ? " 많습니다." : " 적습니다.")}
          </p>
        )
      )}
      <h3>실적과 월 한도</h3>
      {c.minimumSpend > 0 || c.tiers.length > 1 ? (
        <>
          <dl>
            <Pair
              label="최소 전월실적"
              value={
                c.minimumSpend ? money(c.minimumSpend) : "기본 혜택 조건 없음"
              }
            />
            <Pair
              label={
                "전월 " +
                money(maximum ? spend : c.previousTotal) +
                " 중 인정액"
              }
              value={won(prior)}
            />
            <Pair
              label="다음 달 실적 인정 예상"
              value={won(maximum ? prior : c.qualifyingSpend)}
            />
            {!maximum && c.repeatedRate !== c.pickingRate && (
              <Pair
                label="같은 소비 시 다음 달 피킹률"
                value={percent(c.repeatedRate)}
              />
            )}
          </dl>
          {prior < c.minimumSpend && (
            <p className="warning">
              전월 인정액이 {won(c.minimumSpend - prior)} 부족합니다.
            </p>
          )}
          {!maximum && c.performanceGap > 0 && (
            <p className="warning">
              이번 달 소비로는 다음 달 최소 실적에 {won(c.performanceGap)}{" "}
              부족합니다.
            </p>
          )}
        </>
      ) : null}
      <p>{c.performanceDescription}</p>
      {c.tiers.map((t) => {
        const active = maximum ? t.label === c.maxTier : t.applied;
        return (
          <div key={t.label} className={"tier" + (active ? " active" : "")}>
            <strong>
              {t.label}
              {active && " · 적용"}
            </strong>
            <span>{t.limits}</span>
          </div>
        );
      })}
      {bonus.map((b) => (
        <p key={b}>{b} 충족</p>
      ))}
      <h3>혜택별 적용 조건</h3>
      {c.benefits.map((b) => (
        <details key={b.label}>
          <summary>
            <span>
              {b.label} · {b.rate}
            </span>
            <Plus size={16} />
          </summary>
          <p>
            {b.merchants.join(", ")}
            <br />
            {b.note}
          </p>
          {!maximum && (
            <p className="caption">
              {b.count
                ? won(b.spend) +
                  " 인정 · " +
                  b.count +
                  "건 · 혜택 " +
                  won(b.saving)
                : "이번 달 적용된 혜택이 없습니다."}
            </p>
          )}
        </details>
      ))}
      <h3>이용 전 확인</h3>
      {c.cautions.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {c.omitted.length > 0 && (
        <p className="caption">계산에서 제외한 혜택: {c.omitted.join(", ")}</p>
      )}
      <p className="caption">
        자료 기준 {c.source.date} · 실제 청구 금액은 카드사의 가맹점 분류와 승인
        시점에 따라 다를 수 있습니다.
      </p>
      <a
        className="text-action"
        target="_blank"
        href={c.source.url}
        rel="noopener noreferrer"
      >
        카드사 안내 <ArrowUpRight size={16} />
      </a>
    </article>
  );
}
export function Comparison({ cards }: { cards: CardChoice[] }) {
  return (
    <>
      <p className="caption">
        월 {money(cards[0].totalSpend)} · 같은 소비 기준
      </p>
      <table className="comparison">
        <thead>
          <tr>
            <th scope="col">카드</th>
            {cards.map((c) => (
              <th key={c.slug} scope="col">
                <Art card={c} />
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(
            [
              ["이번 달 피킹률", (c) => percent(c.pickingRate)],
              ["1년 평균 피킹률", (c) => percent(c.annualRate)],
              ["월 순혜택", (c) => won(c.netBenefit)],
              ["연 순혜택", (c) => won(c.annualBenefit)],
              ["할인·적립", (c) => won(c.grossBenefit)],
              ["연회비", (c) => won(c.annualFee)],
              [
                "최소 실적",
                (c) => (c.minimumSpend ? money(c.minimumSpend) : "없음"),
              ],
              ["전월 인정", (c) => won(c.previousSpend)],
              [
                "적용 혜택",
                (c) =>
                  c.benefits
                    .filter((b) => b.saving)
                    .map((b) => b.label)
                    .join(", ") || "없음",
              ],
            ] as [string, (c: CardChoice) => string][]
          ).map(([label, fn]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {cards.map((c) => (
                <td key={c.slug}>{fn(c)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
