import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "prisma/dev.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter } as any);

const defaultCategories = [
  { name: "Restaurants", color: "#f97316", icon: "🍽️" },
  { name: "Groceries", color: "#22c55e", icon: "🛒" },
  { name: "Travel", color: "#3b82f6", icon: "✈️" },
  { name: "Amazon", color: "#f59e0b", icon: "📦" },
  { name: "Entertainment", color: "#a855f7", icon: "🎬" },
  { name: "Health", color: "#ef4444", icon: "❤️" },
  { name: "Transportation", color: "#64748b", icon: "🚗" },
  { name: "Subscriptions", color: "#06b6d4", icon: "📱" },
  { name: "Utilities", color: "#84cc16", icon: "💡" },
  { name: "Income", color: "#10b981", icon: "💵" },
  { name: "Shopping", color: "#ec4899", icon: "🛍️" },
  { name: "Other", color: "#6b7280", icon: "💰" },
];

const defaultRules = [
  { categoryName: "Amazon", matchType: "merchant_name", matchValue: "amazon" },
  { categoryName: "Amazon", matchType: "merchant_name", matchValue: "amzn" },
  { categoryName: "Restaurants", matchType: "plaid_category", matchValue: "restaurant" },
  { categoryName: "Restaurants", matchType: "plaid_category", matchValue: "food and drink" },
  { categoryName: "Groceries", matchType: "plaid_category", matchValue: "groceries" },
  { categoryName: "Groceries", matchType: "merchant_name", matchValue: "whole foods" },
  { categoryName: "Groceries", matchType: "merchant_name", matchValue: "trader joe" },
  { categoryName: "Groceries", matchType: "merchant_name", matchValue: "kroger" },
  { categoryName: "Groceries", matchType: "merchant_name", matchValue: "safeway" },
  { categoryName: "Groceries", matchType: "merchant_name", matchValue: "costco" },
  { categoryName: "Travel", matchType: "plaid_category", matchValue: "airlines" },
  { categoryName: "Travel", matchType: "plaid_category", matchValue: "hotels" },
  { categoryName: "Travel", matchType: "plaid_category", matchValue: "travel" },
  { categoryName: "Travel", matchType: "merchant_name", matchValue: "airbnb" },
  { categoryName: "Transportation", matchType: "plaid_category", matchValue: "gas station" },
  { categoryName: "Transportation", matchType: "plaid_category", matchValue: "transportation" },
  { categoryName: "Transportation", matchType: "plaid_category", matchValue: "taxi" },
  { categoryName: "Transportation", matchType: "plaid_category", matchValue: "transit" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "uber" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "lyft" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "clipper" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "caltrain" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "muni" },
  { categoryName: "Transportation", matchType: "merchant_name", matchValue: "bart" },
  { categoryName: "Entertainment", matchType: "plaid_category", matchValue: "entertainment" },
  { categoryName: "Entertainment", matchType: "merchant_name", matchValue: "netflix" },
  { categoryName: "Entertainment", matchType: "merchant_name", matchValue: "spotify" },
  { categoryName: "Entertainment", matchType: "merchant_name", matchValue: "hulu" },
  { categoryName: "Entertainment", matchType: "merchant_name", matchValue: "disney" },
  { categoryName: "Health", matchType: "plaid_category", matchValue: "healthcare" },
  { categoryName: "Health", matchType: "plaid_category", matchValue: "pharmacy" },
  { categoryName: "Subscriptions", matchType: "plaid_category", matchValue: "subscription" },
  { categoryName: "Shopping", matchType: "plaid_category", matchValue: "shops" },
];

async function main() {
  console.log("Seeding default categories...");

  const categoryMap: Record<string, string> = {};

  for (const cat of defaultCategories) {
    const existing = await prisma.customCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: { ...cat, isDefault: true },
    });
    categoryMap[cat.name] = existing.id;
    console.log(`  ✓ ${cat.icon} ${cat.name}`);
  }

  console.log("\nSeeding default rules...");

  for (const rule of defaultRules) {
    const categoryId = categoryMap[rule.categoryName];
    if (!categoryId) continue;

    const existing = await prisma.categoryRule.findFirst({
      where: {
        customCategoryId: categoryId,
        matchType: rule.matchType,
        matchValue: rule.matchValue,
      },
    });

    if (!existing) {
      await prisma.categoryRule.create({
        data: {
          customCategoryId: categoryId,
          matchType: rule.matchType,
          matchValue: rule.matchValue,
        },
      });
      console.log(`  ✓ ${rule.categoryName}: ${rule.matchType} contains "${rule.matchValue}"`);
    }
  }

  console.log("\nSeed complete!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
