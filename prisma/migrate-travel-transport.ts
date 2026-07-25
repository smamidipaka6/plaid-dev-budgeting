import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "prisma/dev.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  // 1. Rename "Gas" → "Transportation" and update icon/color
  const gas = await prisma.customCategory.findUnique({ where: { name: "Gas" } });
  if (gas) {
    await prisma.customCategory.update({
      where: { id: gas.id },
      data: { name: "Transportation", icon: "🚗", color: "#64748b" },
    });
    console.log("✓ Renamed Gas → Transportation");
  } else {
    console.log("⚠ Gas category not found, skipping rename");
  }

  const transport = await prisma.customCategory.findUnique({ where: { name: "Transportation" } });
  const travel    = await prisma.customCategory.findUnique({ where: { name: "Travel" } });

  if (!transport || !travel) {
    console.error("Could not find Transportation or Travel category — aborting");
    return;
  }

  // 2. Remove Uber and Lyft rules from Travel
  const removed = await prisma.categoryRule.deleteMany({
    where: {
      customCategoryId: travel.id,
      matchValue: { in: ["uber", "lyft"] },
    },
  });
  console.log(`✓ Removed ${removed.count} rule(s) from Travel (uber, lyft)`);

  // 3. Add Transportation rules
  const transportRules = [
    { matchType: "merchant_name", matchValue: "uber" },
    { matchType: "merchant_name", matchValue: "lyft" },
    { matchType: "merchant_name", matchValue: "clipper" },
    { matchType: "merchant_name", matchValue: "caltrain" },
    { matchType: "merchant_name", matchValue: "muni" },
    { matchType: "merchant_name", matchValue: "bart" },
    { matchType: "plaid_category", matchValue: "transportation" },
    { matchType: "plaid_category", matchValue: "taxi" },
    { matchType: "plaid_category", matchValue: "transit" },
  ];

  for (const rule of transportRules) {
    const exists = await prisma.categoryRule.findFirst({
      where: { customCategoryId: transport.id, matchType: rule.matchType, matchValue: rule.matchValue },
    });
    if (!exists) {
      await prisma.categoryRule.create({
        data: { customCategoryId: transport.id, ...rule },
      });
      console.log(`✓ Transportation: ${rule.matchType} = "${rule.matchValue}"`);
    } else {
      console.log(`  (already exists) Transportation: "${rule.matchValue}"`);
    }
  }

  console.log("\nMigration complete!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
