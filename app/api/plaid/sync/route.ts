import { NextRequest, NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { fetchAllRules, matchRules } from "@/lib/categorize";
import type { CategoryRule } from "@prisma/client";

async function syncItem(
  item: { id: string; itemId: string; accessToken: string; cursor: string | null },
  rules: CategoryRule[]
) {
  let cursor = item.cursor || undefined;
  let hasMore = true;
  let added = 0;
  let modified = 0;
  let removed = 0;

  while (hasMore) {
    const response = await plaidClient.transactionsSync({
      access_token: item.accessToken,
      cursor,
      count: 500,
    });

    const data = response.data;

    // Process added transactions
    for (const tx of data.added) {
      const account = await prisma.account.findUnique({
        where: { accountId: tx.account_id },
      });

      if (!account) continue;

      const plaidCategory = tx.personal_finance_category?.detailed ||
                            tx.personal_finance_category?.primary || null;

      const categoryId = matchRules(rules, {
        name: tx.name,
        merchantName: tx.merchant_name,
        plaidCategory,
      });

      await prisma.transaction.upsert({
        where: { transactionId: tx.transaction_id },
        update: {
          amount: tx.amount,
          date: tx.date,
          name: tx.name,
          merchantName: tx.merchant_name ?? null,
          plaidCategory,
          pending: tx.pending,
          isoCurrencyCode: tx.iso_currency_code ?? null,
          removed: false,
        },
        create: {
          transactionId: tx.transaction_id,
          accountId: account.id,
          amount: tx.amount,
          date: tx.date,
          name: tx.name,
          merchantName: tx.merchant_name ?? null,
          plaidCategory,
          customCategoryId: categoryId,
          pending: tx.pending,
          isoCurrencyCode: tx.iso_currency_code ?? null,
        },
      });
      added++;
    }

    // Process modified transactions
    for (const tx of data.modified) {
      const account = await prisma.account.findUnique({
        where: { accountId: tx.account_id },
      });

      if (!account) continue;

      const plaidCategory = tx.personal_finance_category?.detailed ||
                            tx.personal_finance_category?.primary || null;

      await prisma.transaction.updateMany({
        where: { transactionId: tx.transaction_id },
        data: {
          amount: tx.amount,
          date: tx.date,
          name: tx.name,
          merchantName: tx.merchant_name ?? null,
          plaidCategory,
          pending: tx.pending,
          isoCurrencyCode: tx.iso_currency_code ?? null,
        },
      });
      modified++;
    }

    // Process removed transactions
    for (const tx of data.removed) {
      await prisma.transaction.updateMany({
        where: { transactionId: tx.transaction_id },
        data: { removed: true },
      });
      removed++;
    }

    cursor = data.next_cursor;
    hasMore = data.has_more;
  }

  // Update cursor and lastSynced
  await prisma.item.update({
    where: { id: item.id },
    data: { cursor, lastSynced: new Date() },
  });

  // Refresh account balances
  try {
    const accountsResponse = await plaidClient.accountsGet({
      access_token: item.accessToken,
    });
    for (const acc of accountsResponse.data.accounts) {
      await prisma.account.updateMany({
        where: { accountId: acc.account_id },
        data: { balance: acc.balances.current ?? null },
      });
    }
  } catch (e) {
    console.error("Failed to refresh balances:", e);
  }

  return { added, modified, removed };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { itemId } = body;

    let items;
    if (itemId) {
      const item = await prisma.item.findUnique({ where: { id: itemId } });
      if (!item) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }
      items = [item];
    } else {
      items = await prisma.item.findMany();
    }

    const rules = await fetchAllRules();
    const results = [];
    for (const item of items) {
      const result = await syncItem(item, rules);
      results.push({ itemId: item.id, ...result });
    }

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    console.error("Sync error:", error?.response?.data || error);
    return NextResponse.json(
      { error: "Sync failed", details: error?.response?.data || error.message },
      { status: 500 }
    );
  }
}
