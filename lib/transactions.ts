import {
  expenseOptions,
  type DiscoveryInput,
  type Expense,
  type Month,
} from "./discovery-types.ts";
import type { ScenarioTransaction } from "../data/verified-card-types.ts";

const times = [
  "",
  "morning",
  "day",
  "lunch",
  "afternoon",
  "evening",
  "late",
  "night",
];
export function readMonth(value: unknown, prior = false): Month {
  if (!value || typeof value !== "object")
    throw new Error("소비 금액을 확인해주세요.");
  const { total, expenses } = value as Month;
  if (!Number.isInteger(total) || total < (prior ? 0 : 1) || total > 10000000)
    throw new Error("월 사용액은 1,000만원까지 원 단위로 입력해주세요.");
  if (!Array.isArray(expenses) || expenses.length > 36)
    throw new Error("월별로 최대 36개까지 입력할 수 있습니다.");
  const items = expenses.map((item: Expense) => {
    const option = expenseOptions.find((o) => o.category === item?.category);
    if (
      !option ||
      !option.merchants.includes(item.merchant) ||
      !times.includes(item.time ?? "")
    )
      throw new Error("소비처와 결제 시간을 확인해주세요.");
    if (
      !Number.isInteger(item.amount) ||
      item.amount < 0 ||
      item.amount > total
    )
      throw new Error("항목별 금액을 확인해주세요.");
    if (
      !Number.isInteger(item.count) ||
      item.count < 1 ||
      item.count > 31 ||
      (item.amount > 0 && item.amount < item.count)
    )
      throw new Error("결제 횟수는 1~31회로 입력해주세요.");
    if (item.weekend && item.count > 8)
      throw new Error("주말 결제는 최대 8일로 가정합니다.");
    return {
      category: item.category,
      merchant: item.merchant,
      amount: item.amount,
      count: item.count,
      night: item.night === true,
      weekend: item.weekend === true,
      autopay: item.autopay === true,
      time: item.time ?? "",
      direct: item.direct === true,
      usd10: item.usd10 === true,
    };
  });
  if (items.reduce((sum, i) => sum + i.amount, 0) > total)
    throw new Error("소비 합계가 월 사용액을 초과합니다.");
  return { total, expenses: items };
}

export function parseDiscoveryInput(value: unknown): DiscoveryInput {
  const month = readMonth(value);
  const input = value as DiscoveryInput;
  if (
    !["easy", "benefit", "maximum", "year"].includes(input.mode) ||
    !["all", "credit", "check"].includes(input.cardType)
  )
    throw new Error("카드 선택 조건을 확인해주세요.");
  if (
    !Number.isInteger(input.maxAnnualFee) ||
    input.maxAnnualFee < 0 ||
    input.maxAnnualFee > 1000000
  )
    throw new Error("연회비 조건을 확인해주세요.");
  return {
    ...month,
    mode: input.mode,
    cardType: input.cardType,
    maxAnnualFee: input.maxAnnualFee,
    previous:
      input.previous === undefined
        ? undefined
        : readMonth(input.previous, true),
    prepay: input.prepay === true,
  };
}

const misc: Record<string, string[]> = {
  전기: ["utility", "monthly_bill"],
  도시가스: ["utility", "monthly_bill"],
  아파트관리비: ["apartment_fee"],
  지방세: ["tax", "local_tax"],
  상품권: ["gift_card"],
  세탁소: ["laundry"],
  CGV: ["cinema"],
  "CGV 온라인 예매": ["cinema", "cgv_online"],
  롯데시네마: ["cinema"],
  메가박스: ["cinema_other"],
};

function tagsFor(e: Expense, channel: ScenarioTransaction["channel"]) {
  const tags: string[] = [channel];
  const { category, merchant, time } = e;
  const at = (...names: string[]) => names.includes(merchant);
  const night =
    time === "morning" ||
    time === "late" ||
    time === "night" ||
    (!time && e.night);
  if (time === "morning" || time === "day") tags.push("day");
  if (time === "lunch") tags.push("day", "lunch");
  if (time === "late" || time === "evening") tags.push("evening");
  if (
    night &&
    (["taxi", "dining", "coffee"].includes(category) ||
      (category === "shopping" &&
        at("옥션", "G마켓", "11번가", "쿠팡", "롯데홈쇼핑")))
  )
    tags.push("night", "mr_life_night");
  if (category === "transport") tags.push("public_transport");
  if (category === "taxi") tags.push("taxi");
  if (category === "fuel") tags.push("fuel_purchase");
  if (category === "shopping") {
    if (at("쿠팡", "네이버페이", "컬리", "SSG.COM", "배민B마트"))
      tags.push("macao_shopping");
    if (at("G마켓", "옥션", "11번가", "농협몰")) tags.push("major_marketplace");
    if (at("쿠팡", "SSG.COM", "네이버플러스 스토어", "무신사", "29CM"))
      tags.push("plan_shop");
  }
  if (category === "mart") {
    if (at("이마트", "롯데마트", "홈플러스")) tags.push("major_mart");
    if (at("이마트", "트레이더스", "롯데마트")) tags.push("plan_mart");
    if (!at("미지정", "농협하나로마트")) tags.push("macao_shopping");
  }
  if (category === "fuel" && !at("미지정", "농협주유소"))
    tags.push("major_fuel");
  if (category === "telecom") tags.push("phone_bill");
  if (e.autopay && ["ott", "telecom", "etc"].includes(category))
    tags.push("recurring");
  if (e.direct && ["coffee", "convenience"].includes(category))
    tags.push("direct");
  if (e.weekend && ["mart", "fuel"].includes(category)) tags.push("weekend");
  if (category === "coffee") {
    if (at("스타벅스", "이디야")) tags.push("coffee_chain");
    if (
      at(
        "스타벅스",
        "이디야",
        "투썸플레이스",
        "커피빈",
        "폴바셋",
        "메가MGC커피",
      )
    )
      tags.push("plan_cafe");
    if (
      e.direct &&
      at(
        "스타벅스",
        "이디야",
        "투썸플레이스",
        "커피빈",
        "매머드커피",
        "메가MGC커피",
      )
    )
      tags.push("bc_cafe");
  }
  if (category === "convenience" && !at("미지정")) {
    tags.push("plan_store");
    if (e.direct) tags.push("direct_store");
    if (at("GS25")) tags.push("gs25");
  }
  if (category === "delivery") {
    if (at("배달의민족", "요기요")) tags.push("delivery_app");
    if (!at("미지정")) tags.push("plan_delivery");
  }
  if (category === "telecom" && at("SKT", "KT", "LG U+")) {
    tags.push("monthly_bill");
    if (e.autopay) tags.push("auto_pay");
  }
  if (category === "ott" && e.autopay) {
    if (
      at(
        "넷플릭스",
        "유튜브 프리미엄",
        "티빙",
        "웨이브",
        "왓챠",
        "디즈니플러스",
        "멜론",
        "지니뮤직",
      )
    )
      tags.push("bc_stream");
    if (
      at(
        "넷플릭스",
        "유튜브 프리미엄",
        "티빙",
        "디즈니플러스",
        "밀리의서재",
        "쿠팡 와우",
        "네이버플러스 멤버십",
      )
    )
      tags.push("plan_stream");
  }
  if (category === "medical" && at("약국")) tags.push("pharmacy");
  if (category === "education" && !at("학원"))
    tags.push(at("대학등록금") ? "university_fee" : "school_fee");
  if (category === "travel" && e.usd10) tags.push("usd10");
  if (category === "etc") {
    tags.push(...(misc[merchant] ?? []));
    if (e.autopay && at("전기", "도시가스", "아파트관리비"))
      tags.push("auto_bill");
  }
  return tags;
}

// Multiple rows preserve different merchants, ticket sizes and times in one category.
export function buildConfirmedTransactions(
  input: Month & { prepay?: boolean },
): ScenarioTransaction[] {
  const tx: ScenarioTransaction[] = [];
  for (const e of input.expenses) {
    if (!e.amount) continue;
    const channel =
      e.category === "travel"
        ? "overseas"
        : e.merchant === "CGV 온라인 예매" ||
            ["shopping", "delivery", "ott"].includes(e.category)
          ? "online"
          : "offline";
    const tags = tagsFor(e, channel);
    const amount = Math.floor(e.amount / e.count);
    for (let i = 0; i < e.count; i++) {
      tx.push({
        id: "expense-" + tx.length,
        category: e.category,
        merchant: e.merchant,
        channel,
        tags,
        amount: amount + Number(i < e.amount % e.count),
      });
    }
  }
  const rest =
    input.total - input.expenses.reduce((sum, i) => sum + i.amount, 0);
  if (rest)
    tx.push({
      id: "general",
      category: "etc",
      channel: "offline",
      merchant: "일반 국내 가맹점",
      tags: ["offline"],
      amount: rest,
    });
  if (input.prepay)
    return tx.map((item) => ({ ...item, tags: [...item.tags, "prepay"] }));
  return tx;
}
