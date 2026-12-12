import { readArchive, cache } from "./naver-archive.mjs";
import { parse } from "node-html-parser";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { createHash } from "node:crypto";

const sets = new Map();
const ids = process.argv.slice(2);
for (const a of readArchive()) {
  if (!a.url || (ids.length && !ids.includes(a.id))) continue;
  const host = new URL(a.url).hostname;
  if (!sets.has(host)) sets.set(host, []);
  sets.get(host).push(a);
}
mkdirSync(cache, { recursive: true });
const normalize = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]/g, "");
const byTime = (a, b) => Number(a.id) - Number(b.id);
for (const list of sets.values()) list.sort(byTime);
let count = 0;
const blocked = new Set();
const misses = new Map();
while ([...sets.values()].some((a) => a.length)) {
  for (const [host, chunk] of sets) {
    if (!chunk.length) continue;
    const { id, c, url, issuer } = chunk.shift();
    if (
      blocked.has(host) ||
      (issuer?.url === url &&
        Date.now() - Date.parse(issuer.checkedAt) < 86400000)
    )
      continue;
    await wait(700);
    const info = {
      id,
      url,
      name: c.cardName,
      checkedAt: new Date().toISOString(),
    };
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if ([403, 429, 401].includes(response.status)) blocked.add(host);
      info.status = response.status;
      if (!response.ok) throw Error("HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      const charset = /euc-kr|ks_c_5601|cp949/i.test(
        (response.headers.get("content-type") ?? "") +
          bytes.subarray(0, 1400).toString(),
      )
        ? "euc-kr"
        : "utf-8";
      const page = parse(new TextDecoder(charset).decode(bytes));
      page
        .querySelectorAll("script,style,noscript,svg")
        .forEach((el) => el.remove());
      info.sha256 = createHash("sha256").update(bytes).digest("hex");
      info.title = page.querySelector("title")?.text.trim();
      info.text = page.structuredText.trim();
      const n = normalize(c.cardName)
        .replace(/^(신한카드|KB국민|삼성카드|bc바로|kb국민)/, "")
        .replace(/카드$/, "");
      info.matched = n.length > 1 && normalize(info.text).includes(n);
      info.terms =
        /연회비/.test(info.text) &&
        /할인|적립|캐시백/.test(info.text) &&
        info.text.length > 450;
      info.stop = info.text
        .split("\n")
        .filter((l) =>
          /((발급|모집|판매|신청).{0,15}(종료|중단|중지|불가|불가능))|단종/.test(
            l,
          ),
        )
        .map((s) => s.slice(0, 160))
        .slice(0, 5);
      if (info.terms) misses.set(host, 0);
      else throw Error("no readable product terms");
    } catch (e) {
      info.error = e.message;
      misses.set(host, (misses.get(host) ?? 0) + 1);
      if (misses.get(host) >= 3) blocked.add(host);
    }
    writeFileSync(cache + "/" + id + ".json", JSON.stringify(info));
    if (++count % 40 === 0) console.log(count, "checked");
  }
}
console.log(count, "new snapshots. Unavailable hosts:", [...blocked]);
