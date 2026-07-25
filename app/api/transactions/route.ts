import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const categoryId = searchParams.get("categoryId");
    const accountIds = searchParams.getAll("accountId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const where: any = { removed: false };

    if (startDate) where.date = { ...where.date, gte: startDate };
    if (endDate) where.date = { ...where.date, lte: endDate };
    if (categoryId === "uncategorized") {
      where.customCategoryId = null;
    } else if (categoryId) {
      where.customCategoryId = categoryId;
    }
    if (accountIds.length > 0) where.accountId = { in: accountIds };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { merchantName: { contains: search } },
      ];
    }

    const expenseWhere = { ...where, amount: { gt: 0 } };
    const creditWhere  = { ...where, amount: { lt: 0 } };

    const [transactions, total, expenseAgg, creditAgg] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          customCategory: true,
          account: { include: { item: true } },
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.transaction.count({ where }),
      prisma.transaction.aggregate({
        where: expenseWhere,
        _sum: { amount: true },
        _avg: { amount: true },
        _max: { amount: true },
        _count: { id: true },
      }),
      prisma.transaction.aggregate({
        where: creditWhere,
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    const stats = {
      totalSpent:   expenseAgg._sum.amount  ?? 0,
      avgExpense:   expenseAgg._avg.amount  ?? 0,
      largestCharge: expenseAgg._max.amount ?? 0,
      expenseCount: expenseAgg._count.id,
      totalCredits: Math.abs(creditAgg._sum.amount ?? 0),
      creditCount:  creditAgg._count.id,
    };

    return NextResponse.json({ transactions, total, page, limit, stats });
  } catch (error) {
    console.error("Get transactions error:", error);
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}
