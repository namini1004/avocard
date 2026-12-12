import { mkdirSync, writeFileSync } from "node:fs";
import { discoverCards } from "../lib/card-discovery.ts";
import { initialDiscovery } from "../lib/discovery-types.ts";
import { archiveIds } from "../data/naver-ids.ts";
const expense = (category, merchant, amount, count, qualifiers = {}) => ({
  category,
  merchant,
  amount,
  count,
  ...qualifiers,
});
const scenarios = [
  ...[30, 40, 50, 70, 100, 120].map((x) => ["일반 국내 결제", x * 10000, []]),
  [
    "교통·커피",
    500000,
    [
      expense("transport", "버스·지하철", 80000, 1),
      expense("coffee", "스타벅스", 60000, 6, { direct: true }),
    ],
  ],
  [
    "쇼핑·배달",
    700000,
    [
      expense("shopping", "쿠팡", 200000, 4),
      expense("delivery", "배달의민족", 100000, 5),
    ],
  ],
  [
    "주유·통신",
    700000,
    [
      expense("fuel", "SK에너지", 200000, 4),
      expense("telecom", "KT", 60000, 1, { autopay: true }),
    ],
  ],
  ["해외 신용", 1000000, [expense("travel", "해외 가맹점", 500000, 5)]],
];
const rows = [
  [
    "시나리오",
    "월결제액",
    "이번달순위",
    "연평균순위",
    "네이버ID",
    "카드명",
    "최소실적",
    "전월인정액",
    "할인적립_원",
    "연회비",
    "월순혜택_원",
    "이번달피킹률_pct",
    "다음달인정액",
    "다음달피킹률_pct",
    "연순혜택_원",
    "연평균피킹률_pct",
    "상세입력_잔액은일반결제",
    "카드사안내",
  ],
];
for (const [name, total, expenses] of scenarios) {
  const input = { ...initialDiscovery, total, expenses };
  const annual = discoverCards({ ...input, mode: "year" }).cards.map(
    (c) => c.slug,
  );
  const { cards } = discoverCards(input);
  cards.forEach((c, i) =>
    rows.push([
      name,
      total,
      i + 1,
      annual.indexOf(c.slug) + 1,
      archiveIds[c.slug],
      c.name,
      c.minimumSpend,
      c.previousSpend,
      Math.round(c.grossBenefit),
      c.annualFee,
      Math.round(c.netBenefit),
      c.pickingRate.toFixed(4),
      c.qualifyingSpend,
      c.repeatedRate.toFixed(4),
      Math.round(c.annualBenefit),
      c.annualRate.toFixed(4),
      JSON.stringify(expenses),
      c.source.url,
    ]),
  );
  console.log(
    name,
    total,
    cards[0].name,
    cards[0].pickingRate.toFixed(2) + "%",
  );
}
mkdirSync("data/integrity", { recursive: true });
writeFileSync(
  "data/integrity/picking-scenarios.csv",
  "\ufeff" +
    rows
      .map((row) =>
        row
          .map((x) => '"' + String(x ?? "").replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n") +
    "\r\n",
);
