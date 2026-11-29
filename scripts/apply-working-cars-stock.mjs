import postgres from "postgres";

const sql = postgres(
  "postgresql://postgres.hxxeelmxthcxbbgcspny:Pocketrccar%4099@aws-0-ap-south-1.pooler.supabase.com:5432/postgres",
  { ssl: "require" }
);

const stockUpdates = [
  // 1. Dares Azure - 1
  { skuId: "dares-azure", variantSlug: "", stock: 1, name: "Dares Azure" },
  // 2. Drift Inferno - 12
  { skuId: "drift-inferno", variantSlug: "", stock: 12, name: "Drift Inferno" },
  // 3. Extreme Street Drift - 2
  { skuId: "extreme-street-drift", variantSlug: "", stock: 2, name: "Extreme Street Drift" },
  // 4. BMW M4 DTM - 4
  { skuId: "bmw-m4-dtm", variantSlug: "", stock: 4, name: "BMW M4 DTM" },
  // 5. Toyota AE86 Trueno 1:20 - 2
  { skuId: "toyota-ae86-20", variantSlug: "", stock: 2, name: "Toyota AE86 Trueno 1:20" },
  // 6. Track Rover - 3
  { skuId: "track-rover", variantSlug: "", stock: 3, name: "Track Rover" },

  // 7. Pocket Porsche - 33 (Blue-1, Green-14, Yellow-12, Multi-6)
  { skuId: "pocket-porsche", variantSlug: "dark-blue", stock: 1, name: "Pocket Porsche · Blue" },
  { skuId: "pocket-porsche", variantSlug: "green", stock: 14, name: "Pocket Porsche · Green" },
  { skuId: "pocket-porsche", variantSlug: "yellow", stock: 12, name: "Pocket Porsche · Yellow" },
  { skuId: "pocket-porsche", variantSlug: "multi", stock: 6, name: "Pocket Porsche · Multi" },

  // 8. Pocket Thar - 13 (Yellow-5, White-2, Blue-6, Black-0)
  { skuId: "pocket-thar", variantSlug: "yellow", stock: 5, name: "Pocket Thar · Yellow" },
  { skuId: "pocket-thar", variantSlug: "white", stock: 2, name: "Pocket Thar · White" },
  { skuId: "pocket-thar", variantSlug: "blue", stock: 6, name: "Pocket Thar · Blue" },
  { skuId: "pocket-thar", variantSlug: "black", stock: 0, name: "Pocket Thar · Black" },

  // 9. Pocket Monster Truck - 30 (Blue-6, Yellow-7, Red-2, Multi-8, White-7)
  { skuId: "pocket-monster", variantSlug: "blue", stock: 6, name: "Pocket Monster Truck · Blue" },
  { skuId: "pocket-monster", variantSlug: "yellow", stock: 7, name: "Pocket Monster Truck · Yellow" },
  { skuId: "pocket-monster", variantSlug: "red-orange", stock: 2, name: "Pocket Monster Truck · Red" },
  { skuId: "pocket-monster", variantSlug: "multi", stock: 8, name: "Pocket Monster Truck · Multi" },
  { skuId: "pocket-monster", variantSlug: "white-red", stock: 7, name: "Pocket Monster Truck · White" },

  // 10. Pocket F1 Classic - 39 (White-19, Red-20)
  { skuId: "pocket-f1-classic", variantSlug: "white", stock: 19, name: "Pocket F1 Classic · White" },
  { skuId: "pocket-f1-classic", variantSlug: "red", stock: 20, name: "Pocket F1 Classic · Red" },

  // 11. Mini-Cybertruck Camper - 1
  { skuId: "cybertruck-camper", variantSlug: "", stock: 1, name: "Mini Cybertruck Camper" },

  // 12. Mini Ferrari Drift - 1 (White-1)
  { skuId: "ferrari-drift", variantSlug: "white", stock: 1, name: "Mini Ferrari Drift · White" },
  { skuId: "ferrari-drift", variantSlug: "black", stock: 0, name: "Mini Ferrari Drift · Black" },
  { skuId: "ferrari-drift", variantSlug: "yellow", stock: 0, name: "Mini Ferrari Drift · Yellow" },
  { skuId: "ferrari-drift", variantSlug: "red", stock: 0, name: "Mini Ferrari Drift · Red" },

  // 13. Mini ATV Quad - 1
  { skuId: "mini-atv", variantSlug: "", stock: 1, name: "Mini ATV Quad" },

  // 14. Toyota Trueno AE86 - 1 - white
  { skuId: "toyota-trueno", variantSlug: "white", stock: 1, name: "Toyota Trueno AE86 · White" },
  { skuId: "toyota-trueno", variantSlug: "red", stock: 0, name: "Toyota Trueno AE86 · Red" },

  // 15. BMW Retro - 17 (White-5, Red-4, Grey-4, Black-4)
  { skuId: "retro-year-e30-drift", variantSlug: "white", stock: 5, name: "Whoosh Retro Year E30 · White" },
  { skuId: "retro-year-e30-drift", variantSlug: "red", stock: 4, name: "Whoosh Retro Year E30 · Red" },
  { skuId: "retro-year-e30-drift", variantSlug: "silver", stock: 4, name: "Whoosh Retro Year E30 · Grey/Silver" },
  { skuId: "retro-year-e30-drift", variantSlug: "black", stock: 4, name: "Whoosh Retro Year E30 · Black" },

  // 16. Heavy Duty Mining truck - 14
  { skuId: "mining-truck", variantSlug: "", stock: 14, name: "Heavy Duty Mining Truck" },

  // 17. Mini RC Excavator - 15
  { skuId: "rc-excavator", variantSlug: "", stock: 15, name: "Mini RC Excavator" },

  // 18. Mini RC Forklift - 18
  { skuId: "rc-forklift", variantSlug: "", stock: 18, name: "Mini RC Forklift" },

  // 19. Skyline GT-R - 1
  { skuId: "skyline-gtr-43", variantSlug: "", stock: 1, name: "Skyline GT-R (1:43)" },

  // 20. Porsche 911 RSR - 2
  { skuId: "porsche-911-rsr-43", variantSlug: "", stock: 2, name: "Porsche 911 RSR (1:43)" },
];

async function main() {
  console.log("Applying working cars stock updates to Postgres inventory table...");

  for (const item of stockUpdates) {
    const existing = await sql`
      SELECT stock FROM inventory
      WHERE site_id = 'prc' AND sku_id = ${item.skuId} AND variant_slug = ${item.variantSlug}
    `;

    const oldStock = existing.length > 0 ? existing[0].stock : "NEW";

    await sql`
      INSERT INTO inventory (site_id, sku_id, variant_slug, stock, updated_at)
      VALUES ('prc', ${item.skuId}, ${item.variantSlug}, ${item.stock}, NOW())
      ON CONFLICT (site_id, sku_id, variant_slug)
      DO UPDATE SET stock = ${item.stock}, updated_at = NOW()
    `;

    console.log(`✓ ${item.name} [${item.skuId}${item.variantSlug ? `:${item.variantSlug}` : ""}]: ${oldStock} -> ${item.stock}`);
  }

  console.log("\nAll 20 items successfully updated in Postgres inventory table!");
  await sql.end();
}

main().catch(console.error);
