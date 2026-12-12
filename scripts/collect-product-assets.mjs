import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const shinhan = (id) =>
  "https://www.shinhancard.com/pconts/static/images/card/plate/" +
  id +
  "_f_d.png";
const lotte = (id) =>
  "https://image.lottecard.co.kr/UploadFiles/ecenterPath/cdInfo/ecenterCdInfoP" +
  id +
  "-A" +
  id +
  "_nm1_v.png";
const bc = (id) =>
  "https://www.bccard.com/images/individual/card/renew/list/card_" +
  id +
  "_a.png";

const products = {
  "bc-macao": bc(101010),
  "bc-modu": bc(103112),
  "nh20-haebom-check":
    "https://card.nonghyup.com/content/imgs/shopmall/pro_img/card/M21012.png",
  "hyundai-zero-edition3-discount":
    "https://www.hyundaicard.com/img/com/card/card_ZROE3_BM_f.png",
  "shinhan-mr-life": shinhan("AUAARH_00_v"),
  "shinhan-simple": shinhan("POGDXC_G7_v"),
  "shinhan-simple-plus": shinhan("POHDXD_G4_v"),
  "shinhan-discount": shinhan("PODDR1_E5_v"),
  "shinhan-change": shinhan("BAAB1E_00_h"),
  "loca-likit-1-5": lotte(15830),
  "loca-likit-2-0": lotte(15835),
  "digiloca-london": lotte(14718),
};

if (process.argv[2] === "--archive") {
  const { archiveIds } = await import("../data/naver-ids.ts");
  const { readArchive } = await import("./naver-archive.mjs");
  const archive = readArchive();
  for (const [slug, id] of Object.entries(archiveIds)) {
    if (slug in products) continue;
    const url = archive.find((a) => Number(a.id) === id).c.cardImageUrl;
    if (new URL(url).origin !== "https://vertical.pstatic.net")
      throw Error("Unexpected asset host");
    products[slug] = url;
  }
}
await mkdir("public/cards", { recursive: true });
for (const [slug, url] of Object.entries(products)) {
  if (process.argv[2] === "--archive") {
    if (!url.includes("vertical.pstatic.net")) continue;
    await new Promise((resolve) => setTimeout(resolve, 1050));
  } else if (process.argv[2] && slug !== process.argv[2]) continue;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if ([403, 429].includes(response.status)) {
      console.error("Stopped at", slug, response.status);
      process.exitCode = 1;
      break;
    }
    if (!response.ok) throw new Error(String(response.status));
    const buffer = Buffer.from(await response.arrayBuffer());
    const asset = sharp(buffer);
    const { width, height } = await asset.metadata();
    if (!width || !height || Math.max(width, height) < 180)
      throw new Error("invalid product photo");
    const photo = await asset
      .resize({
        width: 540,
        height: 620,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 94 })
      .toFile("public/cards/" + slug + ".webp");
    console.log(slug, photo.width, photo.height);
  } catch (error) {
    console.error(slug, error.message);
    process.exitCode = 1;
  }
}
