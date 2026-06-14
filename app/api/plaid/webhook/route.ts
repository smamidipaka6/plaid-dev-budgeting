import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { webhook_type, webhook_code, item_id } = body;

    console.log(`Webhook received: ${webhook_type}/${webhook_code} for item ${item_id}`);

    if (
      webhook_type === "TRANSACTIONS" &&
      (webhook_code === "SYNC_UPDATES_AVAILABLE" ||
        webhook_code === "DEFAULT_UPDATE" ||
        webhook_code === "INITIAL_UPDATE")
    ) {
      const item = await prisma.item.findUnique({ where: { itemId: item_id } });
      if (item) {
        // Trigger sync in background
        fetch(`${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/plaid/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: item.id }),
        }).catch(console.error);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
