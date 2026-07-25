import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchAllRules, matchRules } from "@/lib/categorize";

export async function POST() {
  try {
    const [rules, transactions] = await Promise.all([
      fetchAllRules(),
      prisma.transaction.findMany({
        where: { removed: false },
        select: { id: true, name: true, merchantName: true, plaidCategory: true },
      }),
    ]);

    let updated = 0;
    for (const tx of transactions) {
      const categoryId = matchRules(rules, {
        name: tx.name,
        merchantName: tx.merchantName,
        plaidCategory: tx.plaidCategory,
      });
      if (categoryId !== null) {
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { customCategoryId: categoryId },
        });
        updated++;
      }
    }

    return NextResponse.json({ success: true, updated, total: transactions.length });
  } catch (error: any) {
    console.error("Re-apply error:", error);
    return NextResponse.json({ error: "Re-apply failed" }, { status: 500 });
  }
}
