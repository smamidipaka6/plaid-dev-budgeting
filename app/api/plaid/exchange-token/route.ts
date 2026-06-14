import { NextRequest, NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const { public_token, metadata } = await request.json();

    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token,
    });

    const { access_token, item_id } = exchangeResponse.data;

    const institutionName = metadata?.institution?.name || null;
    const institutionId = metadata?.institution?.institution_id || null;

    const item = await prisma.item.upsert({
      where: { itemId: item_id },
      update: { accessToken: access_token, institutionName, institutionId },
      create: {
        itemId: item_id,
        accessToken: access_token,
        institutionName,
        institutionId,
      },
    });

    // Fetch and store accounts
    const accountsResponse = await plaidClient.accountsGet({
      access_token,
    });

    for (const acc of accountsResponse.data.accounts) {
      await prisma.account.upsert({
        where: { accountId: acc.account_id },
        update: {
          name: acc.name,
          officialName: acc.official_name ?? null,
          type: acc.type,
          subtype: acc.subtype ?? null,
          mask: acc.mask ?? null,
          balance: acc.balances.current ?? null,
        },
        create: {
          accountId: acc.account_id,
          itemId: item.id,
          name: acc.name,
          officialName: acc.official_name ?? null,
          type: acc.type,
          subtype: acc.subtype ?? null,
          mask: acc.mask ?? null,
          balance: acc.balances.current ?? null,
        },
      });
    }

    return NextResponse.json({ success: true, itemId: item.id });
  } catch (error: any) {
    console.error("Error exchanging token:", error?.response?.data || error);
    return NextResponse.json(
      { error: "Failed to exchange token", details: error?.response?.data },
      { status: 500 }
    );
  }
}
