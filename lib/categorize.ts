import { prisma } from "./prisma";

export async function applyCategorizationRules(transaction: {
  name: string;
  merchantName?: string | null;
  plaidCategory?: string | null;
}): Promise<string | null> {
  const rules = await prisma.categoryRule.findMany({
    include: { customCategory: true },
  });

  for (const rule of rules) {
    const val = rule.matchValue.toLowerCase();
    const { matchType } = rule;

    let matched = false;

    if (matchType === "merchant_name") {
      matched = !!(transaction.merchantName?.toLowerCase().includes(val));
    } else if (matchType === "plaid_category") {
      matched = !!(transaction.plaidCategory?.toLowerCase().includes(val));
    } else if (matchType === "contains") {
      matched =
        !!(transaction.name?.toLowerCase().includes(val)) ||
        !!(transaction.merchantName?.toLowerCase().includes(val));
    }

    if (matched) {
      return rule.customCategoryId;
    }
  }

  return null;
}
