import records from "./issuer-records.json" with { type: "json" };
import {
  product,
  rate,
  tiers,
  regulated,
  type Product,
  type Rule,
} from "./additional-cards.ts";
import type { VerifiedCard, BenefitCategory } from "./verified-card-types.ts";

type Key = keyof typeof records;
type Terms = Pick<Product, "summary" | "rules" | "tips"> &
  Partial<
    Pick<
      Product,
      | "limits"
      | "performance"
      | "excludeRewardedSpend"
      | "description"
      | "exclusions"
      | "omitted"
    >
  > & { pointValue?: number };
function reviewed(slug: Key, { pointValue, ...terms }: Terms): VerifiedCard {
  const source = records[slug];
  const card = product({
    slug,
    ...source,
    issuer: source.issuer.replace(/카드$/, ""),
    exclusions: regulated,
    performance: regulated,
    ...terms,
  });
  if (card.performance.minimumSpend !== source.min)
    throw Error("실적 기준 불일치: " + slug);
  card.verification.method =
    "네이버 카드 상세와 카드사 안내 대조 · 주요 금전 혜택";
  card.calculationCoverage = "core_monetary";
  if (pointValue) card.pointValue = pointValue;
  return card;
}
type Extra = Partial<Rule>;
const band = (min: number, pct: number) => ({
  minTransactionAmount: min,
  formula: { kind: "rate" as const, rate: pct / 100 },
});
const fixed = (min: number, amount: number) => ({
  rewardBands: [
    { minTransactionAmount: min, formula: { kind: "fixed" as const, amount } },
  ],
  monthlyCountCap: 1,
});
const at = (
  id: string,
  label: string,
  categories: BenefitCategory[],
  pct: number,
  names: string[],
  note: string,
  extra: Extra = {},
) =>
  rate(id, label, categories, pct, names, note, {
    eligibleMerchants: names,
    ...extra,
  });
const tag = (
  id: string,
  label: string,
  categories: BenefitCategory[],
  pct: number,
  tag: string,
  note: string,
  extra: Extra = {},
) =>
  rate(id, label, categories, pct, [label], note, {
    requiredTags: [tag],
    ...extra,
  });
const basic = (pct: number, extra: Extra = {}) =>
  rate(
    "standard",
    "기본 혜택",
    "all",
    pct,
    ["국내외 일반 가맹점"],
    "제외 업종 및 별도 우대 적용분 제외",
    extra,
  );
const auto = ["recurring"];
const delivery = ["배달의민족", "쿠팡이츠", "요기요"];
const malls = [
  "네이버플러스 스토어",
  "쿠팡",
  "G마켓",
  "옥션",
  "11번가",
  "SSG.COM",
  "컬리",
];
const mart = ["이마트", "롯데마트", "농협하나로마트"];
const cinema = ["CGV", "CGV 온라인 예매", "롯데시네마", "메가박스"];
const online = { capGroupId: "online", performanceWeight: 0.5 };
const offline = { capGroupId: "offline", performanceWeight: 0.5 };
const haebom = reviewed("nh20-haebom", {
  summary: "온라인과 오프라인 한도가 따로 있는 생활 할인",
  description:
    "할인 대상 가맹점 금액의 50%만 실적에 반영합니다. 세금·공과금 등은 제외합니다.",
  limits: tiers(
    [30, 50, 70, 120],
    { online: [6000, 9000, 15000, 25000], offline: [4000, 6000, 10000, 15000] },
    [10000, 15000, 25000, 40000],
  ),
  rules: [
    tag(
      "mall",
      "온라인몰",
      ["shopping"],
      10,
      "major_marketplace",
      "G마켓·옥션·11번가·농협몰 건당 2만원 이상",
      { ...online, rewardBands: [band(20000, 10)] },
    ),
    tag(
      "delivery",
      "배달앱",
      ["delivery"],
      10,
      "delivery_app",
      "배달의민족·요기요 건당 1만원 이상",
      { ...online, rewardBands: [band(10000, 10)] },
    ),
    tag("movie", "CGV 온라인", ["etc"], 0, "cgv_online", "1만원 이상 월 1회", {
      ...online,
      ...fixed(10000, 2000),
    }),
    tag(
      "phone",
      "이동통신",
      ["telecom"],
      0,
      "auto_pay",
      "통신 3사 자동납부 5만원 이상 월 1회",
      { ...offline, ...fixed(50000, 4000) },
    ),
    tag(
      "cafe",
      "커피",
      ["coffee"],
      30,
      "coffee_chain",
      "스타벅스·이디야 건당 1만원 이상, 월 5천원",
      { ...offline, rewardBands: [band(10000, 30)], monthlyCap: 5000 },
    ),
    tag(
      "store",
      "GS25",
      ["convenience"],
      5,
      "direct_store",
      "가두매장 직접 결제 건당 1만원 이상",
      {
        ...offline,
        eligibleMerchants: ["GS25"],
        rewardBands: [band(10000, 5)],
      },
    ),
    rate(
      "bus",
      "대중교통",
      ["transport"],
      10,
      ["버스·지하철"],
      "동일 사업자 후불 교통 월 2만원 이상",
      { ...offline, monthlyCategorySpendMin: 20000 },
    ),
    at(
      "fuel",
      "주유",
      ["fuel"],
      5,
      ["SK에너지", "농협주유소"],
      "건당 3만원 이상, 충전소 제외",
      { ...offline, rewardBands: [band(30000, 5)] },
    ),
    rate(
      "foreign",
      "해외",
      ["travel"],
      2,
      ["해외 가맹점"],
      "건당 2만원 이상, 별도 월 10만원",
      {
        separateFromMainCap: true,
        performanceWeight: 0.5,
        rewardBands: [band(20000, 2)],
        monthlyCap: 100000,
      },
    ),
  ],
  tips: [
    "온라인과 오프라인 잔여 한도는 서로 바꿔 쓸 수 없습니다.",
    "교통은 한 사업자 이용액으로 가정합니다.",
  ],
  omitted: ["도서·앱 결제·교육 콘텐츠 및 선택 서비스"],
});
const excludeDiscount = {
  performance: regulated,
  excludeRewardedSpend: true,
  exclusions: ["gift_card", "prepaid"],
  description:
    "할인받은 결제 건은 할인액이 아닌 결제액 전부를 실적에서 뺍니다. 공과금·관리비·학교 납입금 등도 제외합니다.",
};
const clinic = (extra: Extra) =>
  rate(
    "clinic",
    "병원·약국",
    ["medical"],
    10,
    ["병원", "약국"],
    "해당 업종 직접 결제",
    extra,
  );
const academy = (extra: Extra) =>
  at("academy", "학원", ["education"], 10, ["학원"], "학교 납입금 제외", extra);
const store = (pct: number, extra: Extra) =>
  tag(
    "store",
    "편의점",
    ["convenience"],
    pct,
    "direct_store",
    "GS25·CU·세븐일레븐·이마트24 직접 결제",
    extra,
  );
const ride = (pct: number, extra: Extra) =>
  rate(
    "ride",
    "교통",
    ["transport", "taxi"],
    pct,
    ["버스·지하철", "택시"],
    "시내 대중교통 및 택시",
    extra,
  );
const phone = (pct: number, extra: Extra) =>
  tag(
    "phone",
    "이동통신",
    ["telecom"],
    pct,
    "auto_pay",
    "통신 3사 자동납부",
    extra,
  );
function z(slug: Key, summary: string, areas: Rule[]) {
  const rules = [
    at("mall", "온라인몰", ["shopping"], 10, malls, "공식몰 결제"),
    ...areas,
  ];
  return reviewed(slug, {
    ...excludeDiscount,
    summary,
    rules: rules.map((r) => ({ ...r, capGroupId: r.capGroupId ?? r.label })),
    limits: tiers(
      [50, 100],
      Object.fromEntries(
        rules.map((r) => [r.capGroupId ?? r.label, [6000, 10000]]),
      ),
    ),
    tips: [
      "영역별 월 한도는 독립적입니다. 하루 한 번 제한은 서로 다른 날의 결제로 가정합니다.",
    ],
  });
}
const core = { capGroupId: "focus" };
const side = { capGroupId: "extra", monthlyCap: 5000 };
function lifestyle(
  slug: Key,
  summary: string,
  main: Rule[],
  bills: boolean,
  omitted: string[] = [],
) {
  const secondary = bills
    ? [
        phone(5, side),
        ...["아파트관리비", "도시가스"].map((name) =>
          at(name, name, ["etc"], 5, [name], "자동납부", {
            ...side,
            requiredTags: auto,
          }),
        ),
      ]
    : [
        at(
          "cafe",
          "커피",
          ["coffee"],
          5,
          ["스타벅스", "투썸플레이스", "폴바셋", "이디야", "메가MGC커피"],
          "대상 커피전문점",
        ),
        store(5, side),
        ride(5, side),
      ];
  return reviewed(slug, {
    ...excludeDiscount,
    summary,
    rules: [...main, ...secondary.map((r) => ({ ...r, ...side }))],
    limits: tiers([40, 80, 120], {
      focus: [10000, 20000, 35000],
      extra: [5000, 10000, 15000],
    }),
    tips: [
      "10% 주요 혜택과 5% 추가 혜택 한도는 별도입니다. 추가 혜택은 각 영역별로 최대 월 5천원입니다.",
    ],
    omitted,
  });
}
const mTips =
  "M포인트는 현금 전환 기준 1.5M당 1원입니다. 적립률은 포인트 기준, 순혜택은 원화 기준입니다.";
function premium(slug: "hd-x-save" | "hd-x-cut" | "hd-m" | "hd-mm") {
  const m = slug === "hd-m" || slug === "hd-mm";
  const pct = slug === "hd-mm" ? 10 : 5;
  const base = m ? 1.5 : 1;
  const limited = {
    capGroupId: m ? "우대 M포인트" : "extra",
    minPreviousSpend: 1000000,
    excessRate: base / 100,
  };
  const note = "전월 100만원 이상, 한도 초과분은 기본률";
  const extra = m
    ? [
        at("mall", "온라인몰", ["shopping"], pct, malls, note, limited),
        rate(
          "extra",
          "외식·해외",
          ["dining", "travel"],
          pct,
          ["일반음식점", "해외 가맹점"],
          note,
          limited,
        ),
      ]
    : slug === "hd-x-cut"
      ? [
          store(5, limited),
          at("app", "배달앱", ["delivery"], 5, delivery, note, limited),
        ]
      : [
          at(
            "shop",
            "온라인몰",
            ["shopping"],
            5,
            ["네이버플러스 스토어", "쿠팡", "컬리"],
            note,
            limited,
          ),
          at(
            "family",
            "교육·의료",
            ["education", "medical"],
            5,
            ["학원", "병원", "약국"],
            note,
            limited,
          ),
        ];
  return reviewed(slug, {
    summary: m
      ? "일반 결제와 온라인몰·외식·해외 M포인트 적립"
      : slug === "hd-x-cut"
        ? "편의점·배달앱 우대 할인"
        : "쇼핑·학원·병원 우대 할인",
    performance: ["tax", "gift_card", "prepaid"],
    limits: tiers([50, 100], {
      [limited.capGroupId]: [0, pct === 10 ? 20000 : 10000],
    }),
    rules: [basic(base), ...extra].map((r) => ({
      ...r,
      rewardType: m ? "point" : "discount",
    })),
    pointValue: m ? 2 / 3 : 1,
    tips: [note, ...(m ? [mTips] : [])],
    omitted: slug === "hd-x-cut" ? ["뷰티 등 일부 제휴처"] : [],
  });
}
const hds = [
  z("hd-z-family", "온라인몰·병원·학원·주유·정기결제 할인", [
    clinic({}),
    academy({}),
    tag("fuel", "주유", ["fuel"], 10, "major_fuel", "4대 주유소"),
    phone(10, { capGroupId: "정기결제" }),
    at(
      "bills",
      "생활요금",
      ["etc"],
      10,
      ["도시가스", "아파트관리비"],
      "자동납부, 통신과 한도 공유",
      { capGroupId: "정기결제", requiredTags: auto },
    ),
  ]),
  z("hd-z-work", "온라인몰·편의점·커피·교통·도서 할인", [
    store(10, {}),
    at(
      "coffee",
      "커피",
      ["coffee"],
      10,
      ["스타벅스", "투썸플레이스", "커피빈", "폴바셋"],
      "대상 커피전문점",
    ),
    ride(10, {}),
    at(
      "books",
      "도서",
      ["shopping"],
      10,
      ["교보문고", "YES24"],
      "공식 채널 결제",
    ),
  ]),
  z("hd-z-play", "온라인몰·해외·외식·영화·구독 할인", [
    rate("travel", "해외", ["travel"], 10, ["해외 가맹점"], "해외 결제"),
    rate("meal", "외식", ["dining"], 10, ["음식점"], "일반음식점"),
    at("cinema", "영화", ["etc"], 10, cinema, "공식 예매"),
    at(
      "ott",
      "구독",
      ["ott"],
      10,
      ["넷플릭스", "유튜브 프리미엄", "디즈니플러스", "멜론", "지니뮤직"],
      "공식 채널 정기결제",
      { requiredTags: auto },
    ),
  ]),
  lifestyle(
    "hd-d",
    "외식·배달 중심 할인",
    [
      rate("meal", "외식", ["dining"], 10, ["음식점"], "일반음식점", core),
      at("app", "배달앱", ["delivery"], 10, delivery, "공식 앱 결제", core),
    ],
    false,
  ),
  lifestyle(
    "hd-h",
    "학원·병원비 중심 할인",
    [clinic(core), academy(core)],
    true,
  ),
  lifestyle(
    "hd-o",
    "주유와 생활요금 할인",
    [rate("fuel", "주유", ["fuel"], 10, ["주유소"], "주유소 업종", core)],
    true,
    ["세차·차량 정비 등"],
  ),
  lifestyle(
    "hd-s",
    "온라인몰·마트 중심 할인",
    [
      at(
        "mall",
        "온라인 쇼핑",
        ["shopping"],
        10,
        [...malls, "롯데ON", "CJ온스타일", "현대Hmall", "GS SHOP"],
        "대상 쇼핑몰 공식 결제",
        core,
      ),
      at(
        "mart",
        "마트",
        ["mart"],
        10,
        [...mart, "GS더프레시", "롯데슈퍼", "이마트 에브리데이"],
        "오프라인 매장",
        core,
      ),
    ],
    false,
    ["백화점·아울렛 등"],
  ),
  reviewed("hd-t", {
    summary: "국내 0.7%, 해외 2% 할인",
    rules: [
      basic(0.7, { excludedTags: ["overseas"] }),
      rate("travel", "해외", ["travel"], 2, ["해외 가맹점"], "해외 결제"),
    ],
    tips: ["국내·해외를 나눠 적용합니다."],
    omitted: ["해외 수수료 우대"],
  }),
  reviewed("hd-zero-up", {
    summary: "일반 0.8%, 대상 업종 건당 10만원 이상 1.6%",
    rules: [
      basic(0.8),
      at(
        "large",
        "고액 결제",
        ["shopping", "mart", "education"],
        1.6,
        [
          "네이버플러스 스토어",
          "쿠팡",
          "SSG.COM",
          "G마켓",
          "옥션",
          ...mart,
          "학원",
        ],
        "건당 10만원 이상",
        { rewardBands: [band(100000, 1.6)] },
      ),
      rate("fuel", "주유", ["fuel"], 1.6, ["주유소"], "건당 10만원 이상", {
        rewardBands: [band(100000, 1.6)],
      }),
      phone(1.6, { rewardBands: [band(100000, 1.6)] }),
    ],
    tips: ["각 결제 건이 10만원 이상일 때만 우대를 적용합니다."],
  }),
  reviewed("hd-zero-point", {
    summary: "전월실적 없이 1.2% M포인트 적립",
    rules: [basic(1.2, { rewardType: "point" })],
    pointValue: 2 / 3,
    tips: [mTips],
  }),
  premium("hd-m"),
  premium("hd-mm"),
  premium("hd-x-cut"),
  premium("hd-x-save"),
];
const daily = { capGroupId: "basic" };
const life = { capGroupId: "life" };
const zone = { capGroupId: "food" };
const bc = [
  reviewed("bc-clear", {
    summary: "점심·배달·대중교통 7%, 생활 10% 할인",
    performance: [...regulated, "public_transport", "phone_bill"],
    limits: tiers(
      [15, 30, 50],
      { basic: [2500, 5000, 10000], life: [2500, 5000, 10000] },
      [5000, 10000, 20000],
    ),
    rules: [
      tag(
        "lunch",
        "점심 식사",
        ["dining"],
        7,
        "lunch",
        "11~14시 건당 1만원 이상",
        { ...daily, rewardBands: [band(10000, 7)] },
      ),
      at("app", "배달앱", ["delivery"], 7, delivery, "공식 앱 결제", daily),
      rate(
        "bus",
        "대중교통",
        ["transport"],
        7,
        ["버스·지하철"],
        "시내 교통",
        daily,
      ),
      store(10, life),
      at(
        "mall",
        "온라인 쇼핑",
        ["shopping"],
        10,
        ["쿠팡", "롯데홈쇼핑", "G마켓", "옥션", "11번가", "SSG.COM"],
        "공식몰 결제",
        life,
      ),
      phone(10, life),
      at(
        "ott",
        "스트리밍",
        ["ott"],
        10,
        ["넷플릭스", "유튜브 프리미엄", "멜론", "지니뮤직"],
        "공식 채널 정기결제",
        { ...life, requiredTags: auto },
      ),
    ],
    tips: [
      "대중교통과 통신요금은 실적에서 빠집니다. VISA 브랜드 신규 발급은 중단됐습니다.",
    ],
    omitted: ["뷰티 매장 등"],
  }),
  reviewed("bc-zone", {
    summary: "식음료·쇼핑·구독·전통시장 한도가 각각 적용",
    performance: [...regulated, "public_transport"],
    limits: tiers([30, 60], {
      food: [5000, 10000],
      shopping: [5000, 10000],
      culture: [5000, 10000],
      market: [5000, 10000],
    }),
    rules: [
      at(
        "coffee",
        "커피",
        ["coffee"],
        7,
        ["스타벅스", "투썸플레이스", "이디야", "메가MGC커피", "컴포즈커피"],
        "직영 앱 또는 현장",
        zone,
      ),
      at(
        "app",
        "배달",
        ["delivery"],
        7,
        ["배달의민족", "쿠팡이츠"],
        "공식 앱 결제",
        zone,
      ),
      at(
        "shop",
        "쇼핑",
        ["shopping", "etc"],
        7,
        ["쿠팡", "무신사", "다이소", "올리브영"],
        "대상 가맹점",
        { capGroupId: "shopping" },
      ),
      at(
        "ott",
        "정기결제",
        ["ott"],
        7,
        ["넷플릭스", "유튜브 프리미엄", "네이버플러스 멤버십", "쿠팡 와우"],
        "공식 채널 정기결제",
        { capGroupId: "culture", requiredTags: auto },
      ),
      at(
        "market",
        "전통시장",
        ["etc"],
        7,
        ["전통시장(온누리 가맹점)"],
        "온누리 가맹점 한정",
        { capGroupId: "market" },
      ),
      rate(
        "travel",
        "해외",
        ["travel"],
        1,
        ["해외 가맹점"],
        "전월실적 없이 제공",
        { minPreviousSpend: 0, separateFromMainCap: true },
      ),
    ],
    tips: ["대중교통은 실적 제외, 해외 결제는 별도 한도 없이 할인합니다."],
    omitted: ["간식·일부 제휴 서비스"],
  }),
  reviewed("bc-onoff", {
    summary: "온라인·외식·교통은 건별 한도, 해외는 별도 한도",
    performance: ["apartment_fee", "utility", "gift_card", "prepaid"],
    limits: tiers(
      [30, 60, 90],
      {
        online: [5000, 10000, 15000],
        food: [5000, 10000, 15000],
        transit: [5000, 10000, 15000],
      },
      [10000, 20000, 35000],
    ),
    rules: [
      tag(
        "online",
        "온라인",
        ["shopping", "delivery", "ott", "etc"],
        10,
        "online",
        "국내 온라인 건당 1천원까지",
        { capGroupId: "online", perTransactionCap: 1000 },
      ),
      rate(
        "meal",
        "음식점·커피",
        ["dining", "coffee"],
        10,
        ["음식점", "커피"],
        "건당 1천원까지",
        { capGroupId: "food", perTransactionCap: 1000 },
      ),
      rate(
        "bus",
        "버스·지하철",
        ["transport"],
        10,
        ["버스·지하철"],
        "단일 교통수단 기준 월 2천원",
        { capGroupId: "transit", monthlyCap: 2000 },
      ),
      at(
        "taxi",
        "카카오T",
        ["taxi"],
        10,
        ["카카오T 자동결제"],
        "앱 자동결제 건당 1천원까지",
        { capGroupId: "transit", perTransactionCap: 1000 },
      ),
      rate(
        "travel",
        "해외",
        ["travel"],
        10,
        ["해외 가맹점"],
        "전월 30만원 이상, 별도 월 5천원",
        { separateFromMainCap: true, monthlyCap: 5000 },
      ),
    ],
    tips: [
      "교통 입력은 버스 또는 지하철 한 종류로 계산합니다. 해외 할인은 국내 통합 한도와 별도입니다.",
    ],
    omitted: ["오프라인 간편결제 우대"],
  }),
];
const ibk = [
  reviewed("ibk-point", {
    summary: "월 총액이 아닌 한 건의 결제금액별 차등 적립",
    limits: tiers([50], {}, [50000]),
    rules: [
      basic(0.6, {
        rewardType: "point",
        rewardBands: [
          band(1000000, 3.3),
          band(700000, 2.2),
          band(300000, 1.1),
          band(100000, 0.8),
          band(0, 0.6),
        ],
        note: "건당 10만·30만·70만·100만원 경계, 합계 월 5만 포인트",
      }),
    ],
    tips: ["건당 금액을 알 수 없는 잔액은 0.6%로 계산합니다."],
  }),
  reviewed("ibk-point-38", {
    summary: "기본 1.5%에 해외 5% 또는 지정 온라인몰 0.5% 추가",
    limits: tiers([50], { 해외추가: [15000], 쇼핑추가: [10000] }),
    rules: [
      basic(1.5, { excludedTags: ["fuel_purchase"], rewardType: "point" }),
      rate("fuel", "주유", ["fuel"], 1.5, ["주유소"], "월 결제액 100만원까지", {
        monthlySpendCap: 1000000,
        rewardType: "point",
      }),
      rate(
        "travel",
        "해외 추가",
        ["travel"],
        5,
        ["해외 가맹점"],
        "월 1만 5천 포인트 추가",
        { capGroupId: "해외추가", stackable: true, rewardType: "point" },
      ),
      at(
        "mall",
        "쇼핑 추가",
        ["shopping"],
        0.5,
        ["쿠팡", "G마켓", "옥션", "11번가"],
        "월 1만 포인트 추가",
        { capGroupId: "쇼핑추가", stackable: true, rewardType: "point" },
      ),
    ],
    tips: ["기본 적립과 특별 적립을 더합니다. 해외 수수료는 별도입니다."],
  }),
];
const pay = [
  reviewed("nh-pay", {
    summary: "일반 1%, 온라인 NH페이 1.7%·네이버페이 1.2%",
    limits: tiers([0], { recurringPay: [100000] }),
    rules: [
      basic(1),
      ...["NH페이", "네이버페이"].map((name, i) =>
        at(
          name,
          name,
          ["shopping"],
          i ? 1.2 : 1.7,
          [name],
          "온라인 간편결제, 초과분은 기본률",
          { capGroupId: "recurringPay", excessRate: 0.01 },
        ),
      ),
    ],
    tips: ["온라인 간편결제 우대 한도는 월 10만원입니다."],
    omitted: ["기타 간편결제"],
  }),
  reviewed("hana-travelog-plus", {
    summary: "일반 1%, 하나Pay 1.3%, 해외 신용결제 3% 적립",
    limits: tiers([0], { 특화: [50000] }),
    rules: [
      basic(1, { rewardType: "point" }),
      at("pay", "하나Pay", ["shopping"], 1.3, ["하나Pay"], "하나Pay 결제", {
        rewardType: "point",
      }),
      rate(
        "travel",
        "해외 신용결제",
        ["travel"],
        3,
        ["해외 가맹점"],
        "외화 하나머니가 아닌 신용결제, 월 5만 하나머니",
        { capGroupId: "특화", excessRate: 0.01, rewardType: "point" },
      ),
    ],
    tips: ["해외 결제는 신용결제로 가정하며 환전·해외 수수료는 별도입니다."],
    omitted: ["항공·면세점·여행 제휴처 우대"],
  }),
];
const special = {
  rewardBands: [band(20000, 5)],
  perTransactionSpendCap: 60000,
};
const samsungPerf = [...regulated, "public_transport", "taxi"];
const passes: VerifiedCard[] = [
  {
    ...reviewed("sh-modu", {
      summary: "교통 10% 우선, 간편결제·생활 5% 통합 할인",
      limits: tiers([30, 60], {}, [7000, 15000]),
      rules: [
        rate(
          "bus",
          "대중교통",
          ["transport"],
          10,
          ["버스·지하철"],
          "통합 한도 우선 적용",
        ),
        at(
          "pay",
          "간편결제",
          ["shopping"],
          5,
          ["네이버페이"],
          "건당 2만원 이상",
          special,
        ),
        at(
          "daily",
          "생활",
          ["coffee", "convenience", "delivery", "medical", "etc"],
          5,
          [
            "스타벅스",
            "메가MGC커피",
            "매머드커피",
            "GS25",
            "CU",
            "배달의민족",
            "요기요",
            "병원",
            "약국",
            "올리브영",
          ],
          "건당 2만원 이상",
          special,
        ),
        phone(5, { ...special, monthlyCountCap: 1 }),
        at(
          "ott",
          "OTT",
          ["ott"],
          5,
          ["넷플릭스", "유튜브 프리미엄"],
          "건당 1만원 이상 정기결제",
          {
            requiredTags: auto,
            rewardBands: [band(10000, 5)],
            perTransactionSpendCap: 60000,
          },
        ),
      ],
      tips: [
        "구 K-패스 신한카드입니다. 교통 외 할인은 일 1회, 결제액 6만원까지 적용하며 서로 다른 날 결제한 것으로 봅니다.",
        "실물 후불교통은 전전월 이용액이 반영됩니다. 전전월 내역은 전월과 같다고 봅니다.",
      ],
      omitted: ["정부 교통비 환급·기타 간편결제"],
    }),
    priorityCategory: "transport",
  },
  reviewed("kb-modu", {
    summary: "교통과 생활 할인이 각각 월 5천원까지",
    limits: tiers([30], { transit: [5000], life: [5000] }),
    performance: [...regulated, "public_transport"],
    excludeRewardedSpend: true,
    description:
      "대중교통 및 할인받은 이용 건 전체는 다음 달 실적에서 제외합니다.",
    rules: [
      rate("bus", "대중교통", ["transport"], 10, ["버스·지하철"], "월 5천원", {
        capGroupId: "transit",
      }),
      rate(
        "living",
        "커피·편의점",
        ["coffee", "convenience"],
        5,
        ["커피", "편의점"],
        "건당 1만원 이상",
        { ...life, rewardBands: [band(10000, 5)] },
      ),
      at(
        "movie",
        "약국·영화",
        ["medical", "etc"],
        5,
        ["약국", "CGV", "CGV 온라인 예매", "롯데시네마"],
        "건당 1만원 이상",
        { ...life, rewardBands: [band(10000, 5)] },
      ),
      phone(5, { ...life, rewardBands: [band(10000, 5)] }),
    ],
    tips: ["구 KB국민 K-패스카드입니다. 생활은 건당 1만원 이상입니다."],
    omitted: ["정부 교통비 환급·KB Pay 추가 할인·패스트푸드"],
  }),
  reviewed("samsung-modu", {
    summary: "대중교통·커피·구독·온라인몰 각 영역별 할인",
    performance: samsungPerf,
    limits: tiers([40, 80], {
      transit: [5000, 10000],
      커피: [4000, 8000],
      culture: [4000, 8000],
      shopping: [4000, 8000],
    }),
    rules: [
      rate(
        "bus",
        "대중교통",
        ["transport"],
        10,
        ["버스·지하철"],
        "대중교통은 실적 제외",
        { capGroupId: "transit" },
      ),
      at(
        "coffee",
        "커피",
        ["coffee"],
        20,
        ["스타벅스", "이디야", "투썸플레이스", "커피빈", "블루보틀"],
        "매장 직접 결제만 반영, 임대매장 제외",
        { capGroupId: "커피", requiredTags: ["direct"] },
      ),
      at(
        "ott",
        "디지털 구독",
        ["ott"],
        20,
        [
          "넷플릭스",
          "디즈니플러스",
          "웨이브",
          "유튜브 프리미엄",
          "티빙",
          "멜론",
          "쿠팡 와우",
          "네이버플러스 멤버십",
        ],
        "공식 채널 정기결제",
        { capGroupId: "culture", requiredTags: auto },
      ),
      at(
        "shop",
        "온라인몰",
        ["shopping"],
        3,
        ["쿠팡", "무신사", "SSG.COM", "G마켓", "옥션", "11번가"],
        "공식몰 결제",
        { capGroupId: "shopping" },
      ),
    ],
    tips: ["구 K-패스 삼성카드입니다. 대중교통·택시는 전월실적에서 빠집니다."],
    omitted: ["정부 교통비 환급"],
  }),
  reviewed("samsung-id-simple", {
    summary: "건당 10만원부터 1%, 전월 30만원부터 멤버십·영화 할인",
    performance: samsungPerf,
    exclusions: samsungPerf.filter((t) => t !== "apartment_fee"),
    limits: tiers([0, 30], { 멤버십: [0, 5000], cinema: [0, 3000] }),
    rules: [
      basic(0.7, {
        rewardBands: [band(100000, 1), band(0, 0.7)],
        note: "건당 10만원 미만 0.7%, 이상 1%",
      }),
      at(
        "membership",
        "멤버십",
        ["ott"],
        50,
        ["쿠팡 와우", "컬리멤버스", "네이버플러스 멤버십"],
        "공식 정기결제 월 5천원",
        { capGroupId: "멤버십", requiredTags: auto, minPreviousSpend: 300000 },
      ),
      at("movie", "영화", ["etc"], 0, cinema, "건당 1만원 이상 월 1회", {
        capGroupId: "cinema",
        minPreviousSpend: 300000,
        ...fixed(10000, 3000),
      }),
    ],
    tips: [
      "기본 할인과 멤버십·영화 할인은 중복되지 않습니다. 대중교통·택시는 제외합니다.",
    ],
  }),
];
export const recheckedCards = [
  haebom,
  ...hds,
  ...bc,
  ...ibk,
  ...pay,
  ...passes,
];
