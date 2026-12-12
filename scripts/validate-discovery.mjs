import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { discoverCards } from "../lib/card-discovery.ts";
import { initialDiscovery } from "../lib/discovery-types.ts";
import { verifiedCards } from "../data/verified-cards.ts";
const all = (data = {}) =>
  discoverCards({ ...initialDiscovery, ...data }).cards;
const get = (slug, data) => all(data).find((c) => c.slug === slug);
const line = (category, merchant, amount, count = 1, extra = {}) => ({
  category,
  merchant,
  amount,
  count,
  ...extra,
});
const domesticAfterTrip = get("shinhan-simple", {
  previous: { total: 500000, expenses: [line("travel", "해외 가맹점", 50000)] },
});
assert.equal(
  domesticAfterTrip.annualBenefit,
  domesticAfterTrip.grossBenefit * 12 - domesticAfterTrip.annualFee,
);
assert.equal(domesticAfterTrip.repeatedRate, domesticAfterTrip.pickingRate);
const base = all();
assert.equal(base.length, verifiedCards.length);
assert(!get("loca-likit-1-2"));
assert.equal(base[0].slug, "loca-likit-2-0");
assert.equal(base[0].grossBenefit, 8400);
assert(base.every((c, i) => !i || base[i - 1].pickingRate >= c.pickingRate));
for (const card of base) {
  assert(existsSync("public/cards/" + card.slug + ".webp"));
  assert.match(card.source.url, /^https:\/\//);
  const replay = get(card.slug, card.example);
  assert.equal(replay.pickingRate, card.maximumRate);
  assert.equal(replay.previousGap, 0);
  assert.equal(
    replay.totalSpend,
    card.maximumAllocation.reduce((s, a) => s + a.amount, 0),
  );
  assert.equal(replay.netBenefit, replay.grossBenefit - replay.annualFee / 12);
  assert.equal(
    replay.pickingRate,
    (replay.netBenefit / replay.totalSpend) * 100,
  );
  assert(!replay.tiers.some((t) => t.limits.includes("undefined")));
}
const mr = (data) => get("shinhan-mr-life", data);
const shopping = (merchant = "쿠팡", count = 5, time = "night") => ({
  total: 500000,
  expenses: [line("shopping", merchant, 50000, count, { time })],
});
assert.equal(mr(shopping()).grossBenefit, 5000);
assert.equal(mr(shopping("미지정")).grossBenefit, 0);
assert.equal(mr(shopping("쿠팡", 1)).grossBenefit, 1000);
assert.equal(mr(shopping("쿠팡", 5, "day")).grossBenefit, 0);
assert.equal(mr({}).netBenefit, -1250);
const favorite = mr({}).example;
assert.equal(mr(favorite).grossBenefit, 34000);
assert.equal(mr(favorite).pickingRate.toFixed(2), "6.55");
assert.equal(all(favorite)[0].slug, "shinhan-mr-life");
for (const [total, expected] of [
  [299999, 0],
  [300000, 16000],
  [499999, 16000],
  [500000, 34000],
]) {
  const c = mr({ ...favorite, previous: { total, expenses: [] } });
  assert.equal(c.grossBenefit, expected);
  assert.equal(c.annualBenefit, expected + 11 * 34000 - 15000);
}
const nh = get("nh20-haebom-check", {
  total: 200000,
  expenses: [line("coffee", "스타벅스", 20000)],
});
assert.equal(nh.previousSpend, 190000);
assert.equal(nh.grossBenefit, 0);
assert.equal(
  get("nh20-haebom-check", {
    expenses: [line("etc", "CGV 온라인 예매", 24000, 2)],
  }).grossBenefit,
  2000,
);
assert.equal(
  get("nh20-haebom-check", { expenses: [line("etc", "CGV", 24000, 2)] })
    .grossBenefit,
  0,
);
const macao = get("bc-macao", {
  total: 300000,
  expenses: [line("fuel", "SK에너지", 100000)],
  previous: { total: 300000, expenses: [] },
});
assert.equal(macao.qualifyingSpend, 200000);
assert(macao.pickingRate > macao.repeatedRate);
assert.equal(
  get("shinhan-simple", { expenses: [line("travel", "해외 가맹점", 30000)] })
    .annualFee,
  get("shinhan-simple", {}).annualFee + 3000,
);
assert(all({ mode: "easy" }).every((c) => c.simple && c.minimumSpend === 0));
assert(all({ cardType: "check", maxAnnualFee: 0 }).every((c) => !c.annualFee));
assert.throws(() => all({ total: 0 }));
assert.throws(() => all({ total: 40000, ...shopping("쿠팡", 0) }));
assert.throws(() => all({ expenses: [line("shopping", "스타벅스", 30000)] }));
assert.throws(() =>
  all({
    total: 50000,
    expenses: [
      line("fuel", "SK에너지", 40000),
      line("dining", "음식점", 20000),
    ],
  }),
);
console.log(
  "Discovery OK: " +
    base.length +
    " examples, sources, spending, tiers, constraints, ranking and recurring benefits.",
);
