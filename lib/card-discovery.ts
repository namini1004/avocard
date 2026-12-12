import { verifiedCards } from "../data/verified-cards.ts";
import type {
  CardCapTier,
  VerifiedCard,
  VerifiedBenefitRule,
} from "../data/verified-card-types.ts";
import {
  calculateMonth,
  calculateQualifyingSpend,
  formatWon,
} from "./calculate-v2.ts";
import {
  initialDiscovery,
  type CardChoice,
  type DiscoveryResult,
} from "./discovery-types.ts";
import {
  buildConfirmedTransactions,
  parseDiscoveryInput,
} from "./transactions.ts";
import { exampleFor } from "./card-examples.ts";
export { buildConfirmedTransactions, parseDiscoveryInput };

export function isSimpleCard(card: VerifiedCard) {
  return (
    card.performance.minimumSpend === 0 &&
    card.capTiers.every(
      (t) => t.totalCap === undefined && !Object.keys(t.groupCaps ?? {}).length,
    ) &&
    card.benefitRules.some(
      (rule) =>
        rule.appliesTo === "all" &&
        !rule.requiredTags?.length &&
        !rule.minPreviousSpend &&
        rule.monthlyCap === undefined &&
        rule.monthlyCountCap === undefined &&
        rule.perTransactionCap === undefined &&
        rule.rewardBands.some(
          (b) => !b.minTransactionAmount && b.formula.kind === "rate",
        ),
    )
  );
}

const groups: Record<string, string> = {
  domestic: "주유·장보기 합산",
  online: "온라인",
  offline: "오프라인",
  utility: "월납",
  weekend: "주말",
  time: "시간대",
  daily: "일상",
  recurring: "정기결제",
  transit: "교통",
  cinema: "영화",
};
function limits(card: VerifiedCard, tier: CardCapTier) {
  const parts = [];
  if (tier.totalCap !== undefined)
    parts.push("합계 " + formatWon(tier.totalCap));
  for (const [key, value] of Object.entries(tier.groupCaps ?? {}))
    parts.push(groups[key] + " " + formatWon(value));
  for (const [id, value] of Object.entries(tier.ruleCaps ?? {}))
    parts.push(
      card.benefitRules.find((r) => r.id === id)?.label +
        " " +
        formatWon(value),
    );
  for (const bonus of tier.bonusConditions ?? [])
    parts.push(bonus.label + " 충족 시 합산 " + formatWon(bonus.totalCap));
  return parts.join(" · ") || "월 한도 없음";
}
function rateLabel(rule: VerifiedBenefitRule) {
  return rule.rewardBands
    .map(({ formula }) =>
      formula.kind === "fixed"
        ? formatWon(formula.amount)
        : formula.kind === "per_liter"
          ? formula.wonPerLiter + "원/L"
          : Number((formula.rate * 100).toFixed(3)) + "%",
    )
    .join(" / ");
}

const illustrations = verifiedCards.map((card) => {
  const example = parseDiscoveryInput(exampleFor(card.slug));
  const payments = buildConfirmedTransactions(example);
  const best = calculateMonth(card, payments, payments);
  return {
    card,
    example,
    maximumRate: best.pickingRate,
    maximumSpend: best.currentSpend,
    maximumBenefit: best.netBenefit,
    maximumAllocation: [...new Set(payments.map((p) => p.merchant))].map(
      (label) => ({
        label,
        amount: payments
          .filter((p) => p.merchant === label)
          .reduce((sum, p) => sum + p.amount, 0),
      }),
    ),
    maxFee: Math.round(best.monthlyFee * 12),
    maxQualified: best.previousQualifyingSpend,
    maxGross: best.grossBenefit,
    maxBenefits: best.ruleSavings
      .filter((s) => s.saving > 0)
      .map(({ label, saving }) => ({ label, saving })),
    maxTier: best.appliedTier?.label,
    maxBonus: best.activatedBonusLabels,
  };
});
export function discoverCards(
  rawInput: unknown = initialDiscovery,
): DiscoveryResult {
  const input = parseDiscoveryInput(rawInput);
  const now = buildConfirmedTransactions(input);
  const prior = input.previous
    ? buildConfirmedTransactions(input.previous)
    : now;
  const choices: CardChoice[] = illustrations.map(({ card, ...example }) => {
    const calculation = calculateMonth(card, now, prior);
    const repeat = input.previous
      ? calculateMonth(card, now, now)
      : calculation;
    const qualifyingSpend = calculateQualifyingSpend(card, now);
    const { minimumSpend } = card.performance;
    const simple = isSimpleCard(card);
    const conditions: string[] = [];
    if (minimumSpend) conditions.push("전월 " + minimumSpend / 10000 + "만원");
    if (
      card.benefitRules.some((r) =>
        r.requiredTags?.some((t) =>
          ["night", "weekend", "day", "evening"].includes(t),
        ),
      )
    )
      conditions.push("시간·요일");
    if (
      card.benefitRules.some((r) =>
        r.rewardBands.some((b) => b.minTransactionAmount),
      )
    )
      conditions.push("건당 조건");
    const {
      previousQualifyingSpend: previousSpend,
      grossBenefit,
      monthlyFee,
      netBenefit,
      pickingRate,
    } = calculation;
    return {
      ...example,
      slug: card.slug,
      name: card.name,
      issuer: card.issuer,
      cardType: card.cardType,
      color: card.color,
      summary: card.summary,
      annualFee: Math.round(monthlyFee * 12),
      minimumSpend,
      simple,
      easeLabel: simple ? "무실적·무한도" : "조건부 혜택",
      conditions,
      cautions: card.cautions,
      bestFor: card.bestFor,
      performanceDescription: card.performance.description,
      tiers: card.capTiers.map((t) => ({
        label: t.label,
        limits: limits(card, t),
        applied: t.id === calculation.appliedTier?.id,
      })),
      benefits: card.benefitRules.map((rule, i) => {
        const row = calculation.ruleSavings[i];
        return {
          label: rule.label,
          note: rule.note,
          merchants: rule.merchantScope,
          saving: row.saving,
          spend: row.spend,
          count: row.transactionCount,
          rate: rateLabel(rule),
        };
      }),
      source: {
        url: card.verification.sources[0].url,
        date: card.verification.verifiedAt,
      },
      omitted: card.nonCalculatedBenefits,
      totalSpend: input.total,
      grossBenefit,
      monthlyFee,
      netBenefit,
      feeShortfall: Math.max(0, -netBenefit),
      pickingRate,
      // Keep the same card variant for the year, even if only last month had overseas purchases.
      annualBenefit: grossBenefit + 11 * repeat.grossBenefit - monthlyFee * 12,
      repeatedRate: ((repeat.grossBenefit - monthlyFee) / input.total) * 100,
      previousTotal: input.previous?.total ?? input.total,
      previousSpend,
      qualifyingSpend,
      previousGap: Math.max(0, minimumSpend - previousSpend),
      performanceGap: Math.max(0, minimumSpend - qualifyingSpend),
      bonus: calculation.activatedBonusLabels,
      comparisonDelta: null,
    };
  });
  const eligible = choices.filter(
    (c) =>
      (input.cardType === "all" || c.cardType === input.cardType) &&
      (input.mode === "maximum" ? c.maxFee : c.annualFee) <= input.maxAnnualFee,
  );
  const simple = eligible.filter((c) => c.simple);
  const best = Math.max(...simple.map((c) => c.netBenefit));
  if (simple.length)
    for (const c of eligible) c.comparisonDelta = c.netBenefit - best;
  const cards = (input.mode === "easy" ? simple : eligible).sort(
    (a, b) =>
      (input.mode === "maximum"
        ? b.maximumRate - a.maximumRate
        : b.pickingRate - a.pickingRate) ||
      Number(b.simple) - Number(a.simple) ||
      a.annualFee - b.annualFee,
  );
  return {
    input,
    cards,
    highlights: [...choices]
      .sort((a, b) => b.maximumRate - a.maximumRate)
      .slice(0, 3),
    unassignedSpend:
      input.total - input.expenses.reduce((sum, item) => sum + item.amount, 0),
  };
}
