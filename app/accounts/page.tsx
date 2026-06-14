"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlaidLinkButton } from "@/components/PlaidLink";
import { formatCurrency } from "@/lib/utils";
import { RefreshCw, Trash2, Building2 } from "lucide-react";
import { format } from "date-fns";

interface Account {
  id: string;
  accountId: string;
  name: string;
  officialName: string | null;
  type: string;
  subtype: string | null;
  mask: string | null;
  balance: number | null;
}

interface Item {
  id: string;
  itemId: string;
  institutionName: string | null;
  lastSynced: string | null;
  accounts: Account[];
}

export default function AccountsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/accounts");
      const data = await res.json();
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async (itemId: string) => {
    setSyncing((s) => ({ ...s, [itemId]: true }));
    try {
      await fetch("/api/plaid/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });
      await fetchData();
    } finally {
      setSyncing((s) => ({ ...s, [itemId]: false }));
    }
  };

  const handleRemove = async (itemId: string, name: string) => {
    if (!confirm(`Remove ${name}? All associated transactions will also be deleted.`)) return;
    await fetch("/api/plaid/item", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-[#94a3b8]">
        Loading...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Accounts</h1>
          <p className="text-sm text-[#94a3b8] mt-0.5">
            {items.length} institution{items.length !== 1 ? "s" : ""} connected
          </p>
        </div>
        <PlaidLinkButton onSuccess={fetchData} />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <Building2 className="h-16 w-16 text-[#2d3748]" />
          <h2 className="text-xl font-semibold text-white">No accounts connected</h2>
          <p className="text-[#94a3b8] max-w-md">
            Connect your bank accounts or credit cards to start tracking your finances.
          </p>
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const totalBalance = item.accounts.reduce(
              (s, a) => s + (a.balance || 0),
              0
            );

            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#2d3748] flex items-center justify-center text-lg">
                      🏦
                    </div>
                    <div>
                      <CardTitle className="text-base text-[#e2e8f0] normal-case tracking-normal">
                        {item.institutionName || "Unknown Institution"}
                      </CardTitle>
                      {item.lastSynced && (
                        <p className="text-xs text-[#64748b] mt-0.5">
                          Last synced{" "}
                          {format(new Date(item.lastSynced), "MMM d 'at' h:mm a")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSync(item.id)}
                      disabled={syncing[item.id]}
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${syncing[item.id] ? "animate-spin" : ""}`}
                      />
                      {syncing[item.id] ? "Syncing..." : "Sync"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        handleRemove(item.id, item.institutionName || "this institution")
                      }
                      className="text-[#64748b] hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {item.accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between py-2 border-b border-[#2d3748]/50 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-md bg-[#2d3748] flex items-center justify-center text-xs font-medium text-[#94a3b8]">
                            {acc.mask || "••"}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-[#e2e8f0]">
                              {acc.name}
                            </div>
                            <div className="text-xs text-[#64748b] capitalize">
                              {acc.subtype || acc.type}
                            </div>
                          </div>
                        </div>
                        {acc.balance !== null && (
                          <span className="text-sm font-semibold text-[#e2e8f0]">
                            {formatCurrency(acc.balance)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {item.accounts.length > 1 && (
                    <div className="mt-3 pt-3 border-t border-[#2d3748] flex justify-between text-sm">
                      <span className="text-[#64748b]">Total Balance</span>
                      <span className="font-semibold text-[#e2e8f0]">
                        {formatCurrency(totalBalance)}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
