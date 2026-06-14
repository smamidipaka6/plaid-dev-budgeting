import { NextRequest, NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: NextRequest) {
  try {
    const { itemId } = await request.json();

    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    try {
      await plaidClient.itemRemove({ access_token: item.accessToken });
    } catch (e) {
      console.error("Plaid item remove failed (continuing with local delete):", e);
    }

    await prisma.item.delete({ where: { id: itemId } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete item error:", error);
    return NextResponse.json({ error: "Failed to remove account" }, { status: 500 });
  }
}
