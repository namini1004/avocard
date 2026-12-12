import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { discoverCards } from "../lib/card-discovery.ts";
import { initialDiscovery } from "../lib/discovery-types.ts";
import { verifiedCards } from "../data/verified-cards.ts";
import records from "../data/issuer-records.json" with { type: "json" };
import { archiveIds } from "../data/naver-ids.ts";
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
for (const [slug, id] of Object.entries(archiveIds)) {
  const c = base.find((c) => c.slug === slug);
  assert.equal(records[slug].id, String(id));
  assert.equal(c.annualFee, records[slug].fee, slug);
  assert.equal(c.minimumSpend, records[slug].min, slug);
}
assert.equal(base.length, verifiedCards.length);
assert(!get("loca-likit-1-2"));
assert.equal(base[0].slug, "ibk-point-38");
assert.equal(base[0].grossBenefit, 700000 * 0.015);
assert.equal(base[0].netBenefit, 10500 - 37000 / 12);
assert.equal(get("loca-likit-2-0").grossBenefit, 8400);
assert(base.every((c, i) => !i || base[i - 1].pickingRate >= c.pickingRate));
for (const card of base) {
  assert(existsSync("public/cards/" + card.slug + ".webp"));
  assert.match(card.source.url, /^https:\/\//);
  const replay = get(card.slug, card.example);
  assert.equal(replay.pickingRate, card.maximumRate);
  assert.equal(replay.previousGap, 0);
  assert.equal(replay.performanceGap, 0, card.slug);
  assert(
    Math.abs(replay.annualBenefit - replay.netBenefit * 12) < 0.001,
    card.slug,
  );
  assert(replay.pickingRate > 0);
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
  for (const tier of verifiedCards.find((c) => c.slug === card.slug).capTiers) {
    const threshold = tier.minPreviousSpend;
    const activated = (total) =>
      get(card.slug, { previous: { total, expenses: [] } }).tiers.find(
        (t) => t.applied,
      )?.label;
    assert.equal(activated(threshold), tier.label, card.slug);
    if (threshold > 0)
      assert.notEqual(activated(threshold - 1), tier.label, card.slug);
  }
}
const previous = (total) => ({ total, expenses: [] });
const haebom = (total, expenses, prior) =>
  get("nh20-haebom", { total, expenses, previous: previous(prior) });
const nhExpenses = [
  line("shopping", "G마켓", 60000),
  line("coffee", "스타벅스", 14000),
];
const credit = haebom(300000, nhExpenses, 300000);
assert.equal(credit.minimumSpend, 300000);
assert.equal(credit.grossBenefit, 10000);
assert.equal(credit.qualifyingSpend, 263000);
assert.equal(credit.pickingRate.toFixed(2), "3.06");
assert.equal(credit.annualBenefit, 0);
for (const [prior, expected, online] of [
  [299999, 0, 0],
  [300000, 10000, 6000],
  [499999, 10000, 6000],
  [500000, 15000, 9000],
  [699999, 15000, 9000],
  [700000, 25000, 15000],
  [1199999, 25000, 15000],
  [1200000, 40000, 25000],
]) {
  const shop = line("shopping", "G마켓", 250000);
  assert.equal(haebom(500000, [shop], prior).grossBenefit, online);
  assert.equal(
    haebom(500000, [shop, line("transport", "버스·지하철", 150000)], prior)
      .grossBenefit,
    expected,
  );
}
const alternating = {
  total: 400000,
  expenses: [line("dining", "음식점", 100000)],
  previous: previous(400000),
};
const prioritized = get("sh-modu", {
  total: 300000,
  expenses: [
    line("shopping", "네이버페이", 60000),
    line("transport", "버스·지하철", 70000),
  ],
});
assert.equal(
  prioritized.benefits.find((b) => b.label === "대중교통").saving,
  7000,
);
assert.equal(prioritized.grossBenefit, 7000);
const hdd = get("hd-d", alternating);
assert.equal(hdd.qualifyingSpend, 300000);
assert.equal(hdd.grossBenefit, 10000);
assert.equal(hdd.annualBenefit, 6 * 10000 - 15000);
const annual = all({ ...alternating, mode: "year" });
assert(annual.every((c, i) => !i || annual[i - 1].annualRate >= c.annualRate));
assert.equal(get("ibk-point").grossBenefit, 4200);
assert.equal(
  get("ibk-point", { expenses: [line("shopping", "쿠팡", 700000)] })
    .grossBenefit,
  15400,
);
assert.equal(
  get("ibk-point-38", { expenses: [line("travel", "해외 가맹점", 400000)] })
    .grossBenefit,
  25500,
);
assert.equal(get("hd-zero-point").grossBenefit, 5600);
assert.equal(
  get("hd-x-save", {
    total: 1000000,
    expenses: [line("shopping", "쿠팡", 1000000)],
  }).grossBenefit,
  18000,
);
assert.equal(
  get("hd-z-work", { expenses: [line("shopping", "미지정", 60000)] })
    .grossBenefit,
  0,
);
assert.equal(
  get("bc-onoff", { expenses: [line("shopping", "쿠팡", 120000, 2)] })
    .grossBenefit,
  2000,
);
assert.equal(
  get("bc-clear", {
    expenses: [line("dining", "음식점", 10000, 1, { time: "lunch" })],
  }).grossBenefit.toFixed(),
  "700",
);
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
