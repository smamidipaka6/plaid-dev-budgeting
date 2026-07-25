"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { PlaidLinkButton } from "@/components/PlaidLink";
import { formatCurrency } from "@/lib/utils";
import { RefreshCw, Trash2 } from "lucide-react";
import { format } from "date-fns";

interface Account {
  id: string; accountId: string; name: string;
  officialName: string | null; type: string;
  subtype: string | null; mask: string | null; balance: number | null;
}
interface Item {
  id: string; itemId: string; institutionName: string | null;
  lastSynced: string | null; accounts: Account[];
}

export default function AccountsPage() {
  const [items,   setItems]   = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/accounts");
      const data = await res.json();
      setItems(data.items || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSync = async (itemId: string) => {
    setSyncing(s => ({ ...s, [itemId]: true }));
    try {
      await fetch("/api/plaid/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });
      await fetchData();
    } finally { setSyncing(s => ({ ...s, [itemId]: false })); }
  };

  const handleRemove = async (itemId: string, name: string) => {
    if (!confirm(`Remove ${name}? All transactions will also be deleted.`)) return;
    await fetch("/api/plaid/item", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    fetchData();
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-[#555] text-[13px]">Loading…</div>;
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-0.5">Connected</p>
          <h1 className="text-[24px] font-semibold text-[#f0f0f0] tracking-tight">Accounts</h1>
        </div>
        <PlaidLinkButton onSuccess={fetchData} />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
          <div className="h-14 w-14 rounded-2xl border border-[#1e1e1e] bg-[#0e0e0e] flex items-center justify-center text-[24px]">
            🏦
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-[#d0d0d0] mb-1">No accounts yet</h2>
            <p className="text-[13px] text-[#666] max-w-xs">
              Connect your bank or credit card to start pulling in transactions.
            </p>
          </div>
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => {
            const totalBalance = item.accounts.reduce((s, a) => s + (a.balance || 0), 0);

            return (
              <div key={item.id} className="rounded-xl border border-[#1e1e1e] bg-[#0e0e0e] overflow-hidden">
                {/* Institution header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#141414]">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-[#141414] border border-[#1e1e1e] flex items-center justify-center text-[14px]">
                      🏦
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#e0e0e0]">
                        {item.institutionName || "Unknown Institution"}
                      </p>
                      {item.lastSynced && (
                        <p className="text-[13px] text-[#666] mt-0.5">
                          Synced {format(new Date(item.lastSynced), "MMM d 'at' h:mm a")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSync(item.id)}
                      disabled={syncing[item.id]}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncing[item.id] ? "animate-spin" : ""}`} />
                      {syncing[item.id] ? "Syncing" : "Sync"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemove(item.id, item.institutionName || "this account")}
                      className="text-[#555] hover:text-[#f87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Account rows */}
                <div>
                  {item.accounts.map((acc, i) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between px-5 py-3"
                      style={{ borderBottom: i < item.accounts.length - 1 ? "1px solid #0f0f0f" : "none" }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-md bg-[#141414] border border-[#1a1a1a] flex items-center justify-center">
                          <span className="text-[14px] text-[#555] font-mono font-medium">
                            {acc.mask ?? "••"}
                          </span>
                        </div>
                        <div>
                          <p className="text-[13px] font-medium text-[#c0c0c0]">{acc.name}</p>
                          <p className="text-[13px] text-[#666] capitalize">{acc.subtype || acc.type}</p>
                        </div>
                      </div>
                      {acc.balance !== null && (
                        <span className="text-[14px] font-semibold text-[#d0d0d0] num">
                          {formatCurrency(acc.balance)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Total */}
                {item.accounts.length > 1 && (
                  <div className="flex justify-between items-center px-5 py-3 border-t border-[#141414] bg-[#0a0a0a]">
                    <span className="text-[13px] text-[#666] uppercase tracking-[0.1em]">Total</span>
                    <span className="text-[13px] font-semibold text-[#f0f0f0] num">{formatCurrency(totalBalance)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
