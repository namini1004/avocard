import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename } from "node:path";
import { parse as csv } from "csv-parse/sync";
import {
  extractApolloState,
  findApolloCard,
} from "./refine-card-data-pipeline.mjs";

function issuerURL(c) {
  const u = new URL(c.detailUrl.replaceAll("&amp;", "&"));
  const field = (k) => u.searchParams.get(k);
  const code = c.cardCode;
  if (c.companyCode === "BC" && /^\d{10}$/.test(code))
    return (
      "https://www.bccard.com/app/card/CreditCardMain.do?gdsno=" +
      code.slice(0, 6)
    );
  if (c.companyCode === "LO" && /^P\d+-A\d+$/.test(code))
    return "https://m.lottecard.co.kr/app/LPCDXBA_V100.lc?vtCdKndC=" + code;
  if (c.companyCode === "SS" && /^AAP\d+$/.test(code))
    return (
      "https://www.samsungcard.com/personal/card/cardfinder/UHPPCA0102M0.jsp?code=" +
      code
    );
  if (u.hostname === "card.nonghyup.com" && field("cd_wrs_sqno"))
    return (
      "https://card.nonghyup.com/servlet/IpCc2021R.act?CD_WRS_SQNO=" +
      field("cd_wrs_sqno")
    );
  if (
    ![
      "www.shinhancard.com",
      "www.hyundaicard.com",
      "m.kbcard.com",
      "m.hanacard.co.kr",
      "m.wooricard.com",
      "www.ibk.co.kr",
    ].includes(u.hostname)
  )
    return null;
  const keys = [
    "cardWcd",
    "allianceCode",
    "mainCC",
    "cdPrdCd",
    "CD_PD_SEQ",
    "PDLN_CD",
    "PDGR_CD",
    "PDTM_CD",
    "PDCD",
  ];
  for (const k of [...u.searchParams.keys()])
    if (!keys.includes(k)) u.searchParams.delete(k);
  u.protocol = "https:";
  return u.href;
}
export const readCSV = (path) =>
  csv(readFileSync(path), { columns: true, bom: true, skip_empty_lines: true });
export const cache = "data/raw/naver-audit";
export function readArchive() {
  const table = readCSV("data/refined-db/refined_raw_snapshots.csv");
  const seen = new Set();
  const cards = table.map((row) => {
    const id = new URL(row.source_url).searchParams.get("cardAdId");
    if (!id || seen.has(id)) throw Error("Missing/duplicate ID " + id);
    seen.add(id);
    const file = basename(row.snapshot_path.replaceAll("\\", "/"));
    const raw = readFileSync("data/raw/naver-cards/snapshots/" + file);
    if (createHash("sha256").update(raw).digest("hex") !== row.snapshot_hash)
      throw Error("Snapshot changed: " + id);
    const c = findApolloCard(extractApolloState(raw.toString()), id);
    if (!c || !c.cardName || !c.benefits.length)
      throw Error("Missing detail " + id);
    const path = cache + "/" + id + ".json";
    return {
      id,
      source: row.source_url,
      c,
      hash: row.snapshot_hash,
      url: issuerURL(c),
      issuer: existsSync(path) ? JSON.parse(readFileSync(path)) : null,
    };
  });
  return cards;
}
