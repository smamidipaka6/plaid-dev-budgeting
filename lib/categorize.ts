import { prisma } from "./prisma";
import type { CategoryRule } from "@prisma/client";

export async function fetchAllRules(): Promise<CategoryRule[]> {
  return prisma.categoryRule.findMany();
}

export function matchRules(
  rules: CategoryRule[],
  transaction: {
    name: string;
    merchantName?: string | null;
    plaidCategory?: string | null;
  }
): string | null {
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
