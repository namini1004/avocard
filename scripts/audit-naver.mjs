import { mkdirSync, writeFileSync } from "node:fs";
import { readArchive } from "./naver-archive.mjs";
import { archiveIds } from "../data/naver-ids.ts";

const renamed = {
  10268: "BC 바로 모두의카드",
  10267: "KB 모두의카드",
  10355: "신한 모두의카드",
  10349: "모두의카드 삼성카드",
};
// Only these reviewed products have unconditional base rewards. Never
// interpret a missing minimum as a zero-won threshold for a new product.
const noBaseThreshold = new Set([
  10304, 10615, 10616, 10157, 10589, 10590, 10187, 10323, 10497, 10322, 10534,
  10597,
]);
const archived = readArchive();
const slugs = new Map(
  Object.entries(archiveIds).map(([slug, id]) => [String(id), slug]),
);
if (slugs.size !== Object.keys(archiveIds).length)
  throw Error("Duplicate archive ID");
const records = {};
const rows = [
  [
    "naver_id",
    "issuer",
    "archived_name",
    "domestic_fee",
    "overseas_fee",
    "previous_spend",
    "source",
    "archive_sha256",
    "issuer_url",
    "http",
    "checked_at",
    "issuer_text_sha256",
    "name_match_auto",
    "text_found",
    "decision",
    "rank_slug",
  ],
];
for (const { id, c, source, hash, url, issuer } of archived) {
  const slug = slugs.get(id);
  const min = c.baseRecord?.active ? c.baseRecord.valueFrom : null;
  const read = issuer?.terms === true;
  const discontinued =
    id === "10105" ||
    issuer?.stop?.some(
      (line) =>
        /신규\s*발급.{0,8}(중단|종료|중지)/.test(line) &&
        !/가족|VISA 브랜드/.test(line),
    );
  if (slug) {
    if (min == null && !noBaseThreshold.has(Number(id)))
      throw Error("Unknown threshold: " + slug);
    if (issuer && (issuer.url !== url || String(issuer.id) !== id))
      throw Error("Issuer mismatch: " + slug);
    if (
      discontinued ||
      !url ||
      (!read && c.companyCode !== "LO") ||
      (!c.domesticAnnualFee && !c.foreignAnnualFee)
    )
      throw Error("Recheck " + slug);
    records[slug] = {
      id,
      name: renamed[id] ?? c.cardName,
      issuer: c.companyName,
      fee: c.domesticAnnualFee ?? c.foreignAnnualFee,
      ...(c.foreignAnnualFee > c.domesticAnnualFee && c.domesticAnnualFee
        ? { overseasAnnualFee: c.foreignAnnualFee }
        : {}),
      min: min ?? 0,
      url,
    };
  }
  const decision = slug
    ? read
      ? "산정 대상 · 주요 혜택 대조"
      : "산정 대상 · 기존 별도 자료"
    : discontinued
      ? "발급 중단 확인 필요"
      : !read
        ? "상품 설명 추가 확보 필요"
        : !issuer.matched
          ? "상품명·코드 대조 필요"
          : "한도·실적 규칙 검토 대기";
  rows.push([
    id,
    c.companyName,
    c.cardName,
    c.domesticAnnualFee,
    c.foreignAnnualFee,
    min,
    source,
    hash,
    url,
    issuer?.status,
    issuer?.checkedAt,
    issuer?.sha256,
    issuer?.matched,
    read,
    decision,
    slug,
  ]);
}
if (Object.keys(records).length !== slugs.size)
  throw Error("Missing ranked ID");
mkdirSync("data/integrity", { recursive: true });
writeFileSync(
  "data/integrity/naver-review.csv",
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
writeFileSync(
  "data/issuer-records.json",
  JSON.stringify(records, null, 2) + "\n",
);
console.log(
  archived.length,
  Object.fromEntries(
    Object.entries(Object.groupBy(rows.slice(1), (r) => r.at(-2))).map(
      ([k, v]) => [k, v.length],
    ),
  ),
);
