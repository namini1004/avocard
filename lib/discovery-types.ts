import type { BenefitCategory } from "../data/verified-card-types.ts";

export type ChoiceMode = "easy" | "benefit" | "maximum" | "year";
export type Expense = {
  category: BenefitCategory;
  amount: number;
  count: number;
  merchant: string;
  weekend: boolean;
  night: boolean;
  autopay: boolean;
  time?:
    | "day"
    | "lunch"
    | "afternoon"
    | "evening"
    | "night"
    | "late"
    | "morning"
    | "";
  direct?: boolean;
  usd10?: boolean;
};
export type Month = { total: number; expenses: Expense[] };
export type DiscoveryInput = {
  total: number;
  mode: ChoiceMode;
  cardType: "all" | "credit" | "check";
  maxAnnualFee: number;
  expenses: Expense[];
  previous?: Month;
  prepay?: boolean;
};
export const initialDiscovery: DiscoveryInput = {
  total: 700000,
  mode: "benefit",
  cardType: "all",
  maxAnnualFee: 1000000,
  expenses: [],
};

export const expenseOptions: {
  category: BenefitCategory;
  label: string;
  merchants: string[];
}[] = [
  {
    category: "shopping",
    label: "온라인쇼핑",
    merchants: [
      "미지정",
      "쿠팡",
      "네이버페이",
      "NH페이",
      "하나Pay",
      "교보문고",
      "YES24",
      "롯데ON",
      "CJ온스타일",
      "현대Hmall",
      "GS SHOP",
      "컬리",
      "SSG.COM",
      "G마켓",
      "옥션",
      "11번가",
      "네이버플러스 스토어",
      "무신사",
      "29CM",
      "롯데홈쇼핑",
      "농협몰",
      "배민B마트",
    ],
  },
  {
    category: "mart",
    label: "마트",
    merchants: [
      "미지정",
      "이마트",
      "롯데마트",
      "홈플러스",
      "트레이더스",
      "GS더프레시",
      "롯데슈퍼",
      "농협하나로마트",
      "이마트 에브리데이",
    ],
  },
  {
    category: "fuel",
    label: "주유",
    merchants: [
      "미지정",
      "SK에너지",
      "GS칼텍스",
      "HD현대오일뱅크",
      "S-OIL",
      "농협주유소",
    ],
  },
  {
    category: "coffee",
    label: "커피",
    merchants: [
      "미지정",
      "스타벅스",
      "이디야",
      "투썸플레이스",
      "폴바셋",
      "커피빈",
      "메가MGC커피",
      "매머드커피",
      "블루보틀",
      "컴포즈커피",
      "기타 카페",
    ],
  },
  {
    category: "convenience",
    label: "편의점",
    merchants: ["미지정", "GS25", "CU", "세븐일레븐", "이마트24"],
  },
  {
    category: "delivery",
    label: "배달",
    merchants: ["미지정", "배달의민족", "요기요", "쿠팡이츠", "땡겨요"],
  },
  {
    category: "telecom",
    label: "통신",
    merchants: ["미지정", "SKT", "KT", "LG U+", "알뜰폰"],
  },
  { category: "transport", label: "대중교통", merchants: ["버스·지하철"] },
  { category: "dining", label: "외식", merchants: ["음식점"] },
  { category: "medical", label: "병원·약국", merchants: ["병원", "약국"] },
  { category: "taxi", label: "택시", merchants: ["택시", "카카오T 자동결제"] },
  {
    category: "ott",
    label: "구독",
    merchants: [
      "OTT·구독",
      "넷플릭스",
      "티빙",
      "디즈니플러스",
      "유튜브 프리미엄",
      "멜론",
      "왓챠",
      "지니뮤직",
      "웨이브",
      "밀리의서재",
      "네이버플러스 멤버십",
      "쿠팡 와우",
      "컬리멤버스",
    ],
  },
  { category: "travel", label: "해외", merchants: ["해외 가맹점"] },
  {
    category: "education",
    label: "교육",
    merchants: ["학원", "대학등록금", "초중고 납입금"],
  },
  {
    category: "etc",
    label: "기타·공과금",
    merchants: [
      "전기",
      "도시가스",
      "아파트관리비",
      "지방세",
      "상품권",
      "세탁소",
      "CGV 온라인 예매",
      "CGV",
      "롯데시네마",
      "메가박스",
      "전통시장(온누리 가맹점)",
      "올리브영",
      "다이소",
      "일반 국내 가맹점",
    ],
  },
];

export type CardChoice = {
  slug: string;
  name: string;
  issuer: string;
  cardType: "credit" | "check";
  color: { background: string; foreground: string; accent: string };
  summary: string;
  annualFee: number;
  minimumSpend: number;
  simple: boolean;
  easeLabel: string;
  conditions: string[];
  cautions: string[];
  bestFor: string[];
  performanceDescription: string;
  tiers: { label: string; limits: string; applied: boolean }[];
  source: { url: string; date: string };
  omitted: string[];
  previousSpend: number;
  previousTotal: number;
  repeatedRate: number;
  maxGross: number;
  maxFee: number;
  maxQualified: number;
  maxBenefits: { label: string; saving: number }[];
  maxTier?: string;
  maxBonus: string[];
  example: DiscoveryInput;
  previousGap: number;
  bonus: string[];
  benefits: {
    label: string;
    note: string;
    merchants: string[];
    saving: number;
    spend: number;
    count: number;
    rate: string;
  }[];
  totalSpend: number;
  grossBenefit: number;
  monthlyFee: number;
  netBenefit: number;
  feeShortfall: number;
  pickingRate: number;
  annualBenefit: number;
  annualRate: number;
  qualifyingSpend: number;
  performanceGap: number;
  maximumRate: number;
  maximumSpend: number;
  maximumBenefit: number;
  maximumAllocation: { label: string; amount: number }[];
  comparisonDelta: number | null;
};

export type DiscoveryResult = {
  input: DiscoveryInput;
  cards: CardChoice[];
  highlights: CardChoice[];
  unassignedSpend: number;
};
