import fs from "node:fs";
import postgres from "postgres";

const DB_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres.hxxeelmxthcxbbgcspny:Pocketrccar%4099@aws-0-ap-south-1.pooler.supabase.com:5432/postgres";

const GAMING_IDS = new Set([
  "s10-gamepad-520",
  "game-stick-lite-4k",
  "game-stick-ultra-3d",
  "qa-1rs",
]);

function roundTo99(price) {
  if (price % 100 === 99) return price;
  if (price % 100 === 0) return price - 1; // e.g. 5200 -> 5199
  return Math.ceil(price / 100) * 100 - 1; // e.g. 1429 -> 1499, 1689 -> 1699, 2586 -> 2599
}

async function main() {
  let src = fs.readFileSync("src/lib/products.ts", "utf8");
  const report = JSON.parse(fs.readFileSync("scripts/price-increase-report.json", "utf8"));

  const idRegex = /id:\s*"([^"]+)"/g;
  const matches = [...src.matchAll(idRegex)];

  const updatedReport = [];

  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    if (GAMING_IDS.has(id)) continue;

    const startIdx = matches[i].index;
    const endIdx =
      i + 1 < matches.length
        ? matches[i + 1].index
        : src.indexOf("export function getRetroGamingSkus", startIdx);
    if (endIdx === -1) continue;

    const block = src.slice(startIdx, endIdx);
    const retailMatch = block.match(/retailINR:\s*(\d+)/);
    if (!retailMatch) continue;

    const currentPrice = Number(retailMatch[1]);
    const roundedPrice = roundTo99(currentPrice);

    const updatedBlock = block.replace(/retailINR:\s*\d+/, `retailINR: ${roundedPrice}`);
    src = src.slice(0, startIdx) + updatedBlock + src.slice(endIdx);

    const diff = updatedBlock.length - block.length;
    for (let j = i + 1; j < matches.length; j++) {
      matches[j].index += diff;
    }

    const prevEntry = report.find((r) => r.id === id);
    updatedReport.push({
      id,
      name: prevEntry?.name || id,
      scale: prevEntry?.scale || "",
      oldDiwaliPrice: prevEntry?.oldPrice || currentPrice,
      exactPlus30: currentPrice,
      newRoundedPrice: roundedPrice,
      mrp: prevEntry?.mrp || 0,
    });
  }

  fs.writeFileSync("src/lib/products.ts", src, "utf8");
  fs.writeFileSync("scripts/price-increase-report.json", JSON.stringify(updatedReport, null, 2));
  console.log(`Rounded ${updatedReport.length} products to clean ..99 prices in src/lib/products.ts.`);

  const sql = postgres(DB_URL, { ssl: "require", max: 1 });
  try {
    const overrides = await sql`SELECT sku_id, price_inr FROM product_overrides WHERE price_inr IS NOT NULL`;
    for (const row of overrides) {
      const item = updatedReport.find((r) => r.id === row.sku_id);
      if (item) {
        await sql`UPDATE product_overrides SET price_inr = ${item.newRoundedPrice}, updated_at = NOW() WHERE sku_id = ${row.sku_id}`;
        console.log(`  Updated DB override for ${row.sku_id}: ${row.price_inr} -> ${item.newRoundedPrice}`);
      }
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
