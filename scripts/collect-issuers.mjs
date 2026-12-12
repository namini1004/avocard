import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";
import { parse } from "node-html-parser";
import { verifiedCards } from "../data/verified-cards.ts";

// Keep evidence separate from approved rules. Never promote changed text automatically.
const root = "data/raw/issuers";
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const dir = root + "/" + stamp;
const byURL = new Map();
for (const card of verifiedCards) {
  if (process.argv[2] && card.slug !== process.argv[2]) continue;
  for (const source of card.verification.sources) {
    if (!byURL.has(source.url)) byURL.set(source.url, []);
    byURL.get(source.url).push(card.slug);
  }
}
if (!byURL.size) throw Error("Unknown product");
await mkdir(dir, { recursive: true });
const manifest = [];
for (const [url, products] of byURL) {
  if (manifest.length) await pause(1400);
  const entry = { url, products, capturedAt: new Date().toISOString() };
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(18000) });
    entry.status = response.status;
    entry.resolvedURL = response.url.replace(/;[^?#]+/, "");
    if (!response.ok) throw Error("HTTP " + response.status);
    const raw = Buffer.from(await response.arrayBuffer());
    entry.sha256 = createHash("sha256").update(raw).digest("hex");
    const pdf = raw.subarray(0, 5).toString() === "%PDF-";
    const file = entry.sha256 + (pdf ? ".pdf" : ".html");
    await writeFile(dir + "/" + file, raw);
    entry.raw = file;
    if (!pdf) {
      const encoding = /euc-kr|ks_c_5601|cp949/i.test(
        (response.headers.get("content-type") ?? "") +
          raw.subarray(0, 1400).toString(),
      )
        ? "euc-kr"
        : "utf-8";
      const page = parse(new TextDecoder(encoding).decode(raw));
      page
        .querySelectorAll("script,style,noscript,svg")
        .forEach((node) => node.remove());
      const text = page.structuredText.replace(/[ \t]+/g, " ").trim();
      entry.title = page.querySelector("title")?.text.trim();
      entry.fields = text
        .split("\n")
        .map((s) => s.trim())
        .filter((s) =>
          /연회비|전월|지난달|실적|한도|할인|적립|캐시백|제외|중단|중지/.test(
            s,
          ),
        );
      await writeFile(dir + "/" + entry.sha256 + ".txt", text);
      if (entry.fields.length < 4 || !/연회비/.test(text))
        throw Error("연회비·혜택 텍스트 부족");
    }
    entry.review = pdf ? "pdf" : "text";
  } catch (e) {
    entry.review = "manual";
    entry.reason = e.message;
    process.exitCode = 1;
  }
  manifest.push(entry);
  console.log(
    products.join(", "),
    entry.review,
    entry.reason || entry.fields?.length || "",
  );
  await writeFile(dir + "/manifest.json", JSON.stringify(manifest, null, 2));
  if ([403, 429].includes(entry.status)) break;
}
console.log("Evidence:", dir);
