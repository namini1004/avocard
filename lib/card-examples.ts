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
  "nh20-haebom": {
    total: 337000,
    expenses: [
      row("shopping", "G마켓", 60000),
      row("coffee", "스타벅스", 14000),
    ],
  },
  "nh-pay": {
    total: 1200000,
    expenses: [row("shopping", "NH페이", 1200000, 12)],
  },
  "hana-travelog-plus": { total: 1200000, expenses: [foreign] },
  "ibk-point": {
    total: 1000000,
    expenses: [row("etc", "일반 국내 가맹점", 1000000)],
  },
  "ibk-point-38": {
    total: 500000,
    expenses: [
      row("travel", "해외 가맹점", 300000, 3),
      row("shopping", "쿠팡", 200000, 2),
    ],
  },
  "bc-clear": {
    total: 500000,
    expenses: [
      row("dining", "음식점", 150000, 10, { time: "lunch" }),
      row("shopping", "쿠팡", 100000, 2),
    ],
  },
  "bc-zone": {
    total: 300000,
    expenses: [
      row("delivery", "쿠팡이츠", 72000, 3),
      row("shopping", "쿠팡", 72000, 2),
      row("etc", "전통시장(온누리 가맹점)", 72000, 2),
      row("ott", "넷플릭스", 17000, 1, { autopay: true }),
      row("ott", "유튜브 프리미엄", 15000, 1, { autopay: true }),
      row("ott", "쿠팡 와우", 8000, 1, { autopay: true }),
    ],
  },
  "bc-onoff": {
    total: 300000,
    expenses: [
      row("shopping", "쿠팡", 50000, 5),
      row("dining", "음식점", 50000, 5),
      row("travel", "해외 가맹점", 50000),
    ],
  },
  "sh-modu": {
    total: 600000,
    expenses: [
      row("transport", "버스·지하철", 90000),
      row("shopping", "네이버페이", 120000, 2),
    ],
  },
  "kb-modu": {
    total: 450000,
    expenses: [
      row("transport", "버스·지하철", 50000),
      row("coffee", "스타벅스", 100000, 10),
    ],
  },
  "samsung-modu": {
    total: 450000,
    expenses: [
      row("transport", "버스·지하철", 50000),
      row("coffee", "스타벅스", 20000, 4, { direct: true }),
      row("ott", "넷플릭스", 17000, 1, { autopay: true }),
      row("ott", "쿠팡 와우", 8000, 1, { autopay: true }),
      row("shopping", "쿠팡", 140000, 2),
    ],
  },
  "samsung-id-simple": {
    total: 300000,
    expenses: [
      row("ott", "네이버플러스 멤버십", 5000, 1, { autopay: true }),
      row("ott", "쿠팡 와우", 8000, 1, { autopay: true }),
      row("etc", "CGV", 12000),
      row("shopping", "쿠팡", 275000),
    ],
  },
  "hd-z-family": {
    total: 800000,
    expenses: [
      row("shopping", "쿠팡", 60000),
      row("medical", "병원", 60000),
      row("education", "학원", 60000),
      row("fuel", "SK에너지", 60000),
      row("telecom", "KT", 60000, 1, { autopay: true }),
    ],
  },
  "hd-z-work": {
    total: 800000,
    expenses: [
      row("shopping", "쿠팡", 60000),
      row("convenience", "GS25", 60000, 6, { direct: true }),
      row("coffee", "스타벅스", 60000, 10),
      row("transport", "버스·지하철", 60000),
      row("shopping", "교보문고", 60000),
    ],
  },
  "hd-z-play": {
    total: 800000,
    expenses: [
      row("shopping", "쿠팡", 60000),
      row("dining", "음식점", 60000, 3),
      row("travel", "해외 가맹점", 60000),
      row("etc", "CGV", 60000, 3),
      ...["넷플릭스", "유튜브 프리미엄", "디즈니플러스", "멜론"].map((m) =>
        row("ott", m, 15000, 1, { autopay: true }),
      ),
    ],
  },
  "hd-d": {
    total: 600000,
    expenses: [
      row("dining", "음식점", 100000, 5),
      row("transport", "버스·지하철", 100000),
    ],
  },
  "hd-h": {
    total: 600000,
    expenses: [
      row("medical", "병원", 100000),
      row("etc", "아파트관리비", 100000, 1, { autopay: true }),
    ],
  },
  "hd-o": {
    total: 600000,
    expenses: [
      row("fuel", "SK에너지", 100000, 2),
      row("etc", "아파트관리비", 100000, 1, { autopay: true }),
    ],
  },
  "hd-s": {
    total: 600000,
    expenses: [
      row("shopping", "쿠팡", 100000, 2),
      row("transport", "버스·지하철", 100000),
    ],
  },
  "hd-t": { total: 1200000, expenses: [foreign] },
  "hd-zero-up": {
    total: 1200000,
    expenses: [row("shopping", "쿠팡", 1200000, 12)],
  },
  "hd-zero-point": { total: 1200000, expenses: [] },
  "hd-m": { total: 1000000, expenses: [row("shopping", "쿠팡", 200000, 2)] },
  "hd-mm": { total: 1000000, expenses: [row("shopping", "쿠팡", 200000, 2)] },
  "hd-x-cut": {
    total: 1000000,
    expenses: [row("delivery", "배달의민족", 200000, 10)],
  },
  "hd-x-save": {
    total: 1000000,
    expenses: [row("shopping", "쿠팡", 200000, 2)],
  },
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
