import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const categoryId = searchParams.get("categoryId");
    const accountId = searchParams.get("accountId");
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
    if (accountId) where.accountId = accountId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { merchantName: { contains: search } },
      ];
    }

    const [transactions, total] = await Promise.all([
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
    ]);

    return NextResponse.json({ transactions, total, page, limit });
  } catch (error) {
    console.error("Get transactions error:", error);
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}
