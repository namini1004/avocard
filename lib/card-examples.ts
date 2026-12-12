import {
  initialDiscovery,
  type Expense,
  type DiscoveryInput,
} from "./discovery-types.ts";

function row(
  category: Expense["category"],
  merchant: string,
  amount: number,
  count = 1,
  options: Partial<Expense> = {},
): Expense {
  return {
    category,
    merchant,
    amount,
    count,
    weekend: false,
    night: false,
    autopay: false,
    ...options,
  };
}
const foreign = row("travel", "해외 가맹점", 1200000, 12);
type Example = Pick<DiscoveryInput, "total" | "expenses" | "prepay">;
// Reproducible high-benefit examples. Re-evaluate with the same spend and rules as user input.
const examples: Record<string, Example> = {
  "shinhan-mr-life": {
    total: 500000,
    expenses: [
      row("telecom", "SKT", 50000, 1, { autopay: true }),
      row("etc", "전기", 20000, 1, { autopay: true }),
      row("convenience", "GS25", 50000, 5),
      row("medical", "병원", 50000, 5),
      row("shopping", "쿠팡", 100000, 10, { time: "night" }),
      row("mart", "이마트", 70000, 2, { weekend: true }),
    ],
  },
  "shinhan-discount": {
    total: 400000,
    expenses: [
      row("coffee", "스타벅스", 50000, 5, { time: "day" }),
      row("shopping", "쿠팡", 100000, 2),
      row("telecom", "SKT", 30000, 1, { autopay: true }),
      row("etc", "CGV", 12000),
    ],
  },
  "bc-macao": {
    total: 400000,
    expenses: [
      row("fuel", "SK에너지", 100000),
      row("shopping", "쿠팡", 250000, 5),
      row("travel", "해외 가맹점", 50000),
    ],
  },
  "bc-modu": {
    total: 600000,
    expenses: [
      row("transport", "버스·지하철", 80000),
      row("ott", "넷플릭스", 20000, 1, { autopay: true }),
      row("telecom", "KT", 60000, 1, { autopay: true }),
      row("coffee", "이디야", 40000, 8, { direct: true }),
    ],
  },
  "nh20-haebom-check": {
    total: 768000,
    expenses: [
      row("shopping", "G마켓", 150000, 3),
      row("delivery", "배달의민족", 120000, 6),
      row("coffee", "스타벅스", 15000),
      row("convenience", "GS25", 20000),
      row("transport", "버스·지하철", 30000),
    ],
  },
  "shinhan-simple": { total: 1200000, expenses: [foreign] },
  "shinhan-simple-plus": { total: 1200000, expenses: [foreign] },
  "loca-likit-1-5": { total: 1200000, expenses: [foreign] },
  "loca-likit-2-0": { total: 1200000, expenses: [foreign] },
  "digiloca-london": { total: 1200000, expenses: [], prepay: true },
  "hyundai-zero-edition3-discount": { total: 1200000, expenses: [] },
  "shinhan-change": { total: 300000, expenses: [] },
};
export function exampleFor(slug: string): DiscoveryInput {
  if (!examples[slug]) throw new Error("소비 예시가 없습니다.");
  return { ...initialDiscovery, ...examples[slug] };
}
