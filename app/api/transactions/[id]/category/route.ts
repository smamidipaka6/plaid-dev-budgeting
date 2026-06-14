import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { categoryId } = await request.json();

    const transaction = await prisma.transaction.update({
      where: { id },
      data: { customCategoryId: categoryId || null },
      include: { customCategory: true },
    });

    return NextResponse.json({ transaction });
  } catch (error) {
    console.error("Update category error:", error);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}
