import assert from "node:assert/strict";
import { verifiedCards } from "../data/verified-cards.ts";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3035";
const output = ".tmp-browser";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(12000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
const visible = async () => {
  await page.evaluate(() => document.fonts.ready);
  assert(
    await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          ".sheet-body,.sheet-frame,.rank-item,.tools",
        ),
      ].every((el) => el.scrollWidth <= el.clientWidth + 1),
    ),
    "Horizontal overflow",
  );
};
const snap = async (name) => {
  await visible();
  await page.screenshot({ path: output + "/" + name + ".png" });
};
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const first = page.locator(".rank-row").first();
try {
  assert.equal((await page.goto(base)).status(), 200);
  await page
    .getByText("아는 만큼 보이는 카드", { exact: true })
    .first()
    .waitFor();
  await page.waitForLoadState("networkidle");
  assert.match(await first.innerText(), /1.06%/);
  await page.locator(".loss-toggle").click();
  assert.equal(await page.locator(".rank-item").count(), verifiedCards.length);
  await page.locator(".loss-toggle").click();
  await click("1년 평균");
  assert.match(await first.innerText(), /월평균/);
  await click("내 소비 기준");
  await snap("desktop");
  await page.locator("#find").evaluate((e) => e.scrollIntoView());
  await snap("results");
  await click("최대 피킹률 예시");
  assert.match(await first.innerText(), /6.55%/);
  await first.click();
  await snap("detail");
  await click("이 예시로 비교하기");
  await click("피킹률 순위 보기");
  await page.locator("dialog").waitFor({ state: "hidden" });
  assert.match(await first.innerText(), /6.55%/);
  await click("무실적·무한도");
  assert.doesNotMatch(await first.innerText(), /Mr.Life/);
  await click("필터");
  await page.locator(".filters select").first().selectOption("check");
  await page.locator(".sheet-foot .primary-action").click();
  assert.equal(await page.locator(".rank-row").count(), 0);
  await click("필터 초기화");
  await click("내 소비 기준");
  await page.locator(".add").nth(0).click();
  await page.locator(".add").nth(1).click();
  await click("카드 비교");
  await page.locator(".comparison").waitFor();
  await snap("compare");
  await page.keyboard.press("Escape");
  await click("비교 선택 해제");
  for (const [width, height] of [
    [390, 844],
    [320, 680],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(base);
    await page.waitForLoadState("networkidle");
    await snap("home-" + width);
    await click("내 소비로 피킹률 계산하기");
    await click("50만");
    await click("온라인쇼핑");
    await page.getByLabel("온라인쇼핑 가맹점").selectOption("쿠팡");
    await page.getByLabel("온라인쇼핑 금액").fill("50000");
    await page.getByLabel("온라인쇼핑 횟수").fill("5");
    await page.getByLabel("온라인쇼핑 결제 시간").selectOption("night");
    await snap("edit-" + width);
    await page.getByLabel("전월 사용 내역 따로 입력").check();
    await page.getByLabel("전월 사용액", { exact: true }).fill("300000");
    const res = page.waitForResponse((r) => r.url().endsWith("/api/discovery"));
    await click("피킹률 순위 보기");
    const response = await res;
    assert.equal(response.status(), 200);
    const json = await response.json();
    assert.equal(
      json.cards.find((c) => c.slug === "shinhan-mr-life").grossBenefit,
      5000,
    );
    await page.locator("dialog").waitFor({ state: "hidden" });
    await snap("results-" + width);
    await first.click();
    await page
      .locator(".sheet-body")
      .evaluate((el) => (el.scrollTop = el.scrollHeight));
    await snap("detail-" + width);
    assert((await page.getByLabel("닫기").boundingBox()).y < 40);
    await click("닫기");
    await click("메뉴 열기");
    await click("무실적 카드");
    await visible();
  }
  for (const route of [
    "/compare",
    "/recommend",
    "/cards",
    "/cards/shinhan-mr-life",
  ]) {
    assert.equal((await page.goto(base + route)).status(), 200);
    await visible();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Desktop, tablet, mobile, detail, API, presets, comparison and all page routes OK: " +
      base,
  );
} finally {
  await browser.close();
}
