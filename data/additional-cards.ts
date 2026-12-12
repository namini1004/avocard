import type {
  VerifiedCard,
  VerifiedBenefitRule,
  CardCapTier,
  BenefitCategory,
} from "./verified-card-types.ts";

const reviewed = "2026-12-12";
const shinhan = (id: string) =>
  "https://www.shinhancard.com/pconts/html/card/apply/" + id + ".html";
export const regulated = [
  "tax",
  "utility",
  "apartment_fee",
  "social_insurance",
  "school_fee",
  "university_fee",
  "gift_card",
  "prepaid",
  "public_fee",
];
const lotte = [
  ...regulated,
  "public_transport",
  "taxi",
  "road_toll",
  "interest_free_installment",
];
const links = {
  likit: "https://m.lottecard.co.kr/app/LPBNFDA_V300.lc?evnBultSeq=11340",
  london: "https://m.lottecard.co.kr/app/LPCDXAA_V020.lc",
  modu: "https://www.bccard.com/app/card/CreditCardMain.do?gdsno=103112",
};
export type Rule = Omit<VerifiedBenefitRule, "sourceId" | "rewardType"> & {
  rewardType?: VerifiedBenefitRule["rewardType"];
};
export function rate(
  id: string,
  label: string,
  appliesTo: Rule["appliesTo"],
  pct: number,
  merchantScope: string[],
  note: string,
  extra: Partial<Rule> = {},
): Rule {
  return {
    id,
    label,
    appliesTo,
    merchantScope,
    note,
    rewardBands: [{ formula: { kind: "rate", rate: pct / 100 } }],
    ...extra,
  };
}
export function tiers(
  levels: number[],
  caps: Record<string, number[]>,
  totals?: number[],
): CardCapTier[] {
  return levels.map((level, index) => ({
    id: String(level),
    label: level + "만원 이상",
    minPreviousSpend: level * 10000,
    maxPreviousSpendExclusive: levels[index + 1]
      ? levels[index + 1] * 10000
      : undefined,
    totalCap: totals?.[index],
    groupCaps: Object.fromEntries(
      Object.entries(caps).map(([key, values]) => [key, values[index]]),
    ),
  }));
}
export type Product = {
  slug: string;
  name: string;
  issuer: string;
  fee: number;
  url: string;
  summary: string;
  rules: Rule[];
  exclusions: string[];
  tips: string[];
  limits?: CardCapTier[];
  performance?: string[];
  excludeRewardedSpend?: boolean;
  description?: string;
  omitted?: string[];
  check?: boolean;
  overseasAnnualFee?: number;
};
export function product(p: Product): VerifiedCard {
  const minimumSpend = p.limits?.[0].minPreviousSpend ?? 0;
  const sourceId = p.slug + "-issuer";
  return {
    slug: p.slug,
    name: p.name,
    issuer: p.issuer,
    cardType: p.check ? "check" : "credit",
    status: "active",
    annualFee: p.fee,
    overseasAnnualFee: p.overseasAnnualFee,
    summary: p.summary,
    advertisedBenefit: p.summary,
    performance: {
      minimumSpend,
      defaultWeight: 1,
      excludedTags: p.performance ?? [],
      excludeRewardedSpend: p.excludeRewardedSpend,
      description:
        p.description ??
        (minimumSpend
          ? "전월 인정 실적에 따라 이번 달 혜택이 결정됩니다."
          : "전월실적 조건이 없습니다."),
    },
    capTiers: p.limits ?? [
      { id: "none", label: "실적 조건 없음", minPreviousSpend: 0 },
    ],
    benefitRules: p.rules.map((rule) => ({
      rewardType: "discount",
      minPreviousSpend: minimumSpend,
      ...rule,
      sourceId,
    })),
    excludedBenefitTags: p.exclusions,
    cautions: p.tips,
    bestFor: [p.summary],
    strengths: [p.summary],
    weaknesses: p.tips,
    nonCalculatedBenefits: p.omitted ?? [],
    calculationCoverage: p.omitted?.length ? "core_monetary" : "full_monetary",
    verification: {
      status: "verified",
      verifiedAt: reviewed,
      method: "카드사 상품안내와 혜택 적용 범위 대조",
      sources: [
        {
          id: sourceId,
          type: "issuer_page",
          title: p.name + " 상품안내",
          url: p.url,
          capturedAt: reviewed,
          verifiedFields: ["연회비", "실적 조건", "혜택", "제외 항목"],
        },
      ],
    },
    color: { background: "#343b35", foreground: "#fff", accent: "#deddd8" },
  };
}

function flat(
  slug: string,
  name: string,
  url: string,
  fee: number,
  domestic: number,
  abroad: number,
  issuer: string,
) {
  const isLotte = issuer === "롯데";
  return product({
    slug,
    name,
    url,
    issuer,
    fee,
    overseasAnnualFee: isLotte ? fee : fee + 3000,
    summary: "국내 " + domestic + "% · 해외 " + abroad + "% 할인",
    rules: [
      rate(
        "domestic",
        "국내 가맹점",
        "all",
        domestic,
        ["국내 일반 가맹점"],
        "국내 승인 건 " + domestic + "% 할인. 월 한도 없음.",
        { excludedTags: ["overseas"] },
      ),
      rate(
        "foreign",
        "해외 가맹점",
        ["travel"],
        abroad,
        ["해외 가맹점"],
        "해외 승인 일시불 " +
          abroad +
          "% 할인. 국내 결제대행사를 거치면 국내 할인 적용.",
        { requiredTags: ["overseas"] },
      ),
    ],
    exclusions: isLotte
      ? lotte
      : [...regulated, "pharmacy", "interest_free_installment"],
    tips: [
      isLotte
        ? "대중교통·택시·공과금·관리비·상품권·무이자할부 등은 할인에서 제외됩니다."
        : "약국·공과금·관리비·상품권·무이자할부 등은 할인에서 제외됩니다.",
      isLotte
        ? "해외겸용 기준입니다."
        : "국내전용 기준이며 해외 지출을 입력하면 해외겸용 연회비를 적용합니다.",
    ],
    omitted: slug.endsWith("plus")
      ? ["신규회원 캐시백", "가족카드 분기별 캐시백"]
      : [],
  });
}

const daily = "각 영역 하루 1회, 월 5회까지 건당 5만원 한도.";
function dailyPlan(
  id: string,
  label: string,
  category: BenefitCategory,
  pct: number,
  tag: string,
  merchants: string[],
) {
  return rate(id, label, [category], pct, merchants, pct + "% 할인. " + daily, {
    requiredTags: tag ? [tag] : [],
    capGroupId: "daily",
    perTransactionCap: 500 * pct,
    monthlyCountCap: 5,
  });
}
function timed(
  id: string,
  title: string,
  category: BenefitCategory,
  tags: string[],
  merchants: string[],
  hours: string,
) {
  return rate(
    id,
    title,
    [category],
    10,
    merchants,
    hours + " 10% 할인. 하루 1회, 건당 최대 1,000원.",
    { requiredTags: tags, capGroupId: "time", perTransactionCap: 1000 },
  );
}
function field(
  id: string,
  title: string,
  category: BenefitCategory,
  tag: string,
  min: number,
) {
  return rate(
    id,
    title,
    [category],
    5,
    [title + " 지정 매장"],
    "일반 매장 직접 결제 건당 " +
      min.toLocaleString("ko-KR") +
      "원 이상 5% 할인. 간편결제 제외.",
    {
      requiredTags: [tag],
      rewardBands: [
        { minTransactionAmount: min, formula: { kind: "rate", rate: 0.05 } },
      ],
    },
  );
}
export const additionalCards: VerifiedCard[] = [
  flat(
    "loca-likit-1-5",
    "LOCA LIKIT 1.5",
    links.likit,
    10000,
    0.8,
    1.5,
    "롯데",
  ),
  flat("loca-likit-2-0", "LOCA LIKIT 2.0", links.likit, 20000, 1.2, 2, "롯데"),
  flat(
    "shinhan-simple",
    "신한카드 Simple Plan",
    shinhan("credit/1237253_2207"),
    15000,
    1,
    2,
    "신한",
  ),
  flat(
    "shinhan-simple-plus",
    "신한카드 Simple Plan+",
    shinhan("credit/1237252_2207"),
    47000,
    1.5,
    2,
    "신한",
  ),
  product({
    slug: "digiloca-london",
    name: "디지로카 London",
    issuer: "롯데",
    fee: 20000,
    url: links.london,
    summary: "기본 0.7% · 즉시결제 시 합산 1.7% 캐시백",
    rules: [
      rate(
        "london-base",
        "기본 캐시백",
        "all",
        0.7,
        ["국내외 가맹점"],
        "국내외 대상 일시불 0.7% 캐시백.",
        { rewardType: "cashback" },
      ),
      rate(
        "london-fast",
        "즉시결제 캐시백",
        "all",
        1.7,
        ["롯데카드 앱·홈페이지"],
        "일시불 이용 다음 날부터 5영업일 내 건별 즉시결제 시 기본 포함 1.7%.",
        { requiredTags: ["prepay"], rewardType: "cashback" },
      ),
    ],
    exclusions: lotte,
    tips: [
      "택시·대중교통·관리비·세금·공과금·무이자할부·나누기 이용액 등은 제외됩니다.",
    ],
    omitted: ["Weekly 자동결제 추가 캐시백"],
  }),
  product({
    slug: "shinhan-change",
    name: "신한카드 Change-Up 체크",
    issuer: "신한",
    check: true,
    fee: 0,
    url: shinhan("check/1192502_2206"),
    summary: "국내 결제 0.3% 마이신한포인트 적립",
    rules: [
      rate(
        "change",
        "국내 포인트",
        "all",
        0.3,
        ["국내 가맹점"],
        "국내 대상 결제액의 0.3% 적립. 1포인트를 1원으로 환산합니다.",
        { rewardType: "point" },
      ),
    ],
    limits: tiers([30], {}),
    exclusions: ["overseas", "local_tax", "gift_card", "prepaid"],
    performance: ["overseas", "gift_card", "prepaid"],
    description:
      "해외 이용액·선불카드 충전액 등은 실적에서 제외됩니다. 후불교통은 전전월 기준입니다.",
    tips: [
      "신한은행 외화 결제계좌가 필요합니다. 지방세·포인트 사용액·상품권 등은 적립에서 제외됩니다.",
    ],
    omitted: ["해외 수수료 면제"],
  }),
  product({
    slug: "bc-modu",
    name: "BC 바로 모두의카드",
    issuer: "BC",
    fee: 6000,
    url: links.modu,
    summary: "대중교통·스트리밍 15% · 생활비 5% 할인",
    limits: tiers(
      [30, 60, 100],
      { transit: [7000, 12000, 15000] },
      [10000, 20000, 30000],
    ),
    performance: regulated,
    exclusions: ["gift_card", "prepaid"],
    description:
      "관리비·세금·공과금·등록금·상품권 등은 실적에서 제외됩니다. 교통비는 매입 시점 기준입니다.",
    tips: [
      "교통 할인은 통합한도 안에서 적용됩니다. 참여 지역과 회원 가입 조건을 확인하세요.",
      "해외겸용 Mastercard 기준입니다. 해외 이용 수수료는 별도입니다.",
    ],
    omitted: ["정부·지자체 교통 환급금"],
    rules: [
      rate(
        "transit",
        "대중교통",
        ["transport"],
        15,
        ["시내버스", "지하철"],
        "후불교통 15% 할인. 고속·시외·공항버스와 선불 충전 제외.",
        { requiredTags: ["public_transport"], capGroupId: "transit" },
      ),
      rate(
        "ott",
        "스트리밍",
        ["ott"],
        15,
        [
          "넷플릭스",
          "유튜브 프리미엄",
          "티빙",
          "웨이브",
          "왓챠",
          "디즈니플러스",
          "멜론",
          "지니뮤직",
        ],
        "공식 채널 정기결제 15%. 앱마켓·간편결제·통신 합산 제외.",
        { requiredTags: ["bc_stream"] },
      ),
      rate(
        "phone",
        "통신요금",
        ["telecom"],
        5,
        ["SKT", "KT", "LG U+"],
        "통신 3사 자동이체 5%.",
        { requiredTags: ["auto_pay"] },
      ),
      field("store", "편의점", "convenience", "direct_store", 5000),
      field("cafe", "카페", "coffee", "bc_cafe", 3000),
      rate(
        "overseas",
        "해외",
        ["travel"],
        3,
        ["해외 가맹점"],
        "건당 미화 10달러 이상인 해외 결제 3%.",
        { requiredTags: ["usd10"] },
      ),
    ],
  }),
  product({
    slug: "shinhan-discount",
    name: "신한카드 Discount Plan",
    issuer: "신한",
    fee: 15000,
    url: shinhan("credit/1232369_2207"),
    summary: "쇼핑·식비 10% · 정기결제 최대 20% 할인",
    limits: tiers(
      [40, 80, 120],
      {
        time: [5000, 10000, 15000],
        daily: [10000, 20000, 30000],
        recurring: [3000, 7000, 10000],
        cinema: [5000, 5000, 5000],
      },
      [23000, 42000, 60000],
    ),
    performance: [...regulated, "rail"],
    description:
      "관리비·전기·도시가스는 할인돼도 실적에서 빠집니다. 세금·보험료·상품권·철도도 제외됩니다.",
    exclusions: ["gift_card", "prepaid", "interest_free_installment"],
    tips: [
      "브랜드 직영 채널·일반 매장 결제 기준입니다. 임대 매장이나 다른 가맹점으로 승인된 결제는 제외될 수 있습니다.",
      "시간대별·일상·정기결제·영화 한도는 각각 적용됩니다.",
    ],
    omitted: [
      "매월 1일 첫 거래 추가 할인",
      "잡화·카셰어링·미용실·온라인서점",
      "연간 정비·테마파크",
    ],
    rules: [
      timed(
        "cafe",
        "카페",
        "coffee",
        ["plan_cafe", "day"],
        [
          "스타벅스",
          "투썸플레이스",
          "폴바셋",
          "커피빈",
          "메가MGC커피",
          "이디야",
        ],
        "07~15시",
      ),
      timed(
        "meal",
        "음식점",
        "dining",
        ["day"],
        ["음식점", "패스트푸드"],
        "07~15시",
      ),
      timed(
        "store",
        "편의점",
        "convenience",
        ["plan_store", "evening"],
        ["CU", "GS25", "세븐일레븐", "이마트24"],
        "18~22시",
      ),
      timed(
        "delivery",
        "배달",
        "delivery",
        ["plan_delivery", "evening"],
        ["배달의민족", "요기요", "쿠팡이츠", "땡겨요"],
        "앱 내 결제 18~22시",
      ),
      dailyPlan("mart", "마트", "mart", 10, "plan_mart", [
        "이마트",
        "트레이더스",
        "롯데마트",
      ]),
      dailyPlan("mall", "온라인 쇼핑", "shopping", 10, "plan_shop", [
        "네이버플러스 스토어",
        "쿠팡",
        "SSG.COM",
        "무신사",
        "29CM",
      ]),
      dailyPlan("fuel", "주유", "fuel", 5, "major_fuel", [
        "4대 정유사 (LPG 제외)",
      ]),
      dailyPlan("taxi", "택시", "taxi", 5, "taxi", ["택시 업종"]),
      dailyPlan("medical", "병원·약국", "medical", 5, "", [
        "일반 병원",
        "약국",
        "치과",
      ]),
      dailyPlan("foreign", "해외", "travel", 5, "overseas", ["해외 일시불"]),
      rate(
        "phone",
        "이동통신",
        ["telecom"],
        10,
        ["SKT", "KT", "LG U+"],
        "첫 자동납부 건 10%, 최대 5천원.",
        {
          requiredTags: ["auto_pay"],
          perTransactionCap: 5000,
          monthlyCountCap: 1,
          capGroupId: "recurring",
        },
      ),
      rate(
        "utility",
        "관리비·공과금",
        ["etc"],
        10,
        ["전기", "도시가스", "아파트관리비"],
        "자동납부 건당 최대 5천원, 10% 할인.",
        {
          requiredTags: ["auto_bill"],
          perTransactionCap: 5000,
          capGroupId: "recurring",
        },
      ),
      rate(
        "stream",
        "구독·멤버십",
        ["ott"],
        20,
        [
          "넷플릭스",
          "티빙",
          "유튜브 프리미엄",
          "디즈니플러스",
          "밀리의서재",
          "네이버플러스 멤버십",
          "쿠팡 와우",
        ],
        "공식 홈페이지 정기결제 20%, 건당 최대 2천원.",
        {
          requiredTags: ["plan_stream"],
          perTransactionCap: 2000,
          capGroupId: "recurring",
        },
      ),
      {
        id: "film",
        label: "영화 예매",
        appliesTo: ["etc"],
        merchantScope: ["CGV", "롯데시네마"],
        requiredTags: ["cinema"],
        monthlyCountCap: 1,
        capGroupId: "cinema",
        rewardBands: [
          {
            minTransactionAmount: 12000,
            formula: { kind: "fixed", amount: 5000 },
          },
        ],
        note: "공식 예매 1만2천원 이상 월 1회 5천원 할인.",
      },
    ],
  }),
];
