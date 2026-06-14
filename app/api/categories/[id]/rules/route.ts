import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rules = await prisma.categoryRule.findMany({
      where: { customCategoryId: id },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ rules });
  } catch (error) {
    console.error("Get rules error:", error);
    return NextResponse.json({ error: "Failed to fetch rules" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { matchType, matchValue } = await request.json();

    if (!matchType || !matchValue?.trim()) {
      return NextResponse.json({ error: "matchType and matchValue are required" }, { status: 400 });
    }

    const rule = await prisma.categoryRule.create({
      data: {
        customCategoryId: id,
        matchType,
        matchValue: matchValue.trim().toLowerCase(),
      },
    });

    return NextResponse.json({ rule });
  } catch (error) {
    console.error("Create rule error:", error);
    return NextResponse.json({ error: "Failed to create rule" }, { status: 500 });
  }
}
