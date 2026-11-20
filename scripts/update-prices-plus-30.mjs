import fs from "node:fs";
import postgres from "postgres";

const DB_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres.hxxeelmxthcxbbgcspny:Pocketrccar%4099@aws-0-ap-south-1.pooler.supabase.com:5432/postgres";

const GAMING_IDS = new Set([
  "s10-gamepad-520",
  "game-stick-lite-4k",
  "game-stick-ultra-3d",
]);

async function main() {
  let src = fs.readFileSync("src/lib/products.ts", "utf8");

  // Match each product block in PRODUCTS array
  const idRegex = /id:\s*"([^"]+)"/g;
  const matches = [...src.matchAll(idRegex)];

  const report = [];

  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    if (GAMING_IDS.has(id)) continue;

    const startIdx = matches[i].index;
    const endIdx = i + 1 < matches.length ? matches[i + 1].index : src.indexOf("export function getRetroGamingSkus", startIdx);
    if (endIdx === -1) continue;

    const block = src.slice(startIdx, endIdx);
    const nameMatch = block.match(/name:\s*"([^"]+)"/);
    const scaleMatch = block.match(/scale:\s*"([^"]+)"/);
    const retailMatch = block.match(/retailINR:\s*(\d+)/);
    const mrpMatch = block.match(/mrpINR:\s*(\d+)/);

    if (!retailMatch || !mrpMatch) continue;

    const oldPrice = Number(retailMatch[1]);
    const mrp = Number(mrpMatch[1]);
    const newPrice = Math.round(oldPrice * 1.3);

    const updatedBlock = block.replace(/retailINR:\s*\d+/, `retailINR: ${newPrice}`);
    src = src.slice(0, startIdx) + updatedBlock + src.slice(endIdx);

    // Re-adjust regex indices if length changed
    const diff = updatedBlock.length - block.length;
    for (let j = i + 1; j < matches.length; j++) {
      matches[j].index += diff;
    }

    report.push({
      id,
      name: nameMatch ? nameMatch[1] : id,
      scale: scaleMatch ? scaleMatch[1] : "",
      oldPrice,
      newPrice,
      mrp,
    });
  }

  fs.writeFileSync("src/lib/products.ts", src, "utf8");
  console.log(`Updated ${report.length} products in src/lib/products.ts (+30%).`);

  // Check Supabase product_overrides table
  const sql = postgres(DB_URL, { ssl: "require", max: 1 });
  try {
    const overrides = await sql`SELECT sku_id, price_inr, mrp_inr FROM product_overrides WHERE price_inr IS NOT NULL`;
    console.log(`Found ${overrides.length} price overrides in Supabase product_overrides.`);
    for (const row of overrides) {
      const item = report.find((r) => r.id === row.sku_id);
      if (item) {
        await sql`UPDATE product_overrides SET price_inr = ${item.newPrice}, updated_at = NOW() WHERE sku_id = ${row.sku_id}`;
        console.log(`  Updated DB override for ${row.sku_id}: ${row.price_inr} -> ${item.newPrice}`);
      }
    }
  } finally {
    await sql.end();
  }

  fs.writeFileSync("scripts/price-increase-report.json", JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
