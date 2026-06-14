import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentMonthRange, getLastMonthRange } from "@/lib/utils";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  try {
    const { startDate: thisStart, endDate: thisEnd } = getCurrentMonthRange();
    const { startDate: lastStart, endDate: lastEnd } = getLastMonthRange();

    // Current month transactions (excluding pending and income-type)
    const thisMonthTxns = await prisma.transaction.findMany({
      where: {
        date: { gte: thisStart, lte: thisEnd },
        removed: false,
        pending: false,
        amount: { gt: 0 }, // debits only
      },
      include: { customCategory: true },
    });

    const lastMonthTxns = await prisma.transaction.findMany({
      where: {
        date: { gte: lastStart, lte: lastEnd },
        removed: false,
        pending: false,
        amount: { gt: 0 },
      },
      include: { customCategory: true },
    });

    // Spending by category this month
    const categoryTotals: Record<string, { name: string; color: string; icon: string; total: number }> = {};
    for (const tx of thisMonthTxns) {
      const key = tx.customCategoryId || "uncategorized";
      if (!categoryTotals[key]) {
        categoryTotals[key] = {
          name: tx.customCategory?.name || "Uncategorized",
          color: tx.customCategory?.color || "#6b7280",
          icon: tx.customCategory?.icon || "💰",
          total: 0,
        };
      }
      categoryTotals[key].total += tx.amount;
    }

    const categoryBreakdown = Object.entries(categoryTotals)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total);

    const thisMonthTotal = thisMonthTxns.reduce((s, t) => s + t.amount, 0);
    const lastMonthTotal = lastMonthTxns.reduce((s, t) => s + t.amount, 0);

    // Recent transactions
    const recentTransactions = await prisma.transaction.findMany({
      where: { removed: false },
      include: {
        customCategory: true,
        account: { include: { item: true } },
      },
      orderBy: { date: "desc" },
      take: 10,
    });

    // Monthly totals for last 6 months
    const monthlyTotals = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const start = format(startOfMonth(d), "yyyy-MM-dd");
      const end = format(endOfMonth(d), "yyyy-MM-dd");

      const txns = await prisma.transaction.findMany({
        where: {
          date: { gte: start, lte: end },
          removed: false,
          pending: false,
          amount: { gt: 0 },
        },
      });

      monthlyTotals.push({
        month: format(d, "MMM yyyy"),
        shortMonth: format(d, "MMM"),
        total: txns.reduce((s, t) => s + t.amount, 0),
      });
    }

    // Connected accounts
    const accounts = await prisma.account.findMany({
      include: { item: true },
    });

    return NextResponse.json({
      thisMonthTotal,
      lastMonthTotal,
      categoryBreakdown,
      recentTransactions,
      monthlyTotals,
      accounts,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
