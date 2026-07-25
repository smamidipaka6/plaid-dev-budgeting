"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlaidLinkButton } from "@/components/PlaidLink";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { RefreshCw, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { format } from "date-fns";

interface DashboardData {
  thisMonthTotal: number;
  lastMonthTotal: number;
  categoryBreakdown: Array<{ id: string; name: string; color: string; icon: string; total: number }>;
  recentTransactions: Array<{
    id: string; name: string; merchantName: string | null; amount: number; date: string;
    customCategory: { name: string; color: string; icon: string } | null;
    account: { name: string; item: { institutionName: string | null } };
  }>;
  monthlyTotals: Array<{ month: string; shortMonth: string; total: number }>;
  accounts: Array<{ id: string; name: string; balance: number | null; item: { institutionName: string | null } }>;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: "10px",
  fontSize: "12px",
  color: "#c0c0c0",
};

export default function DashboardPage() {
  const [data, setData]     = useState<DashboardData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [syncing, setSyncing]   = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res  = await fetch("/api/dashboard");
      const json = await res.json();
      setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/plaid/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await fetchData();
    } finally { setSyncing(false); }
  };

  const monthChange = data && data.lastMonthTotal > 0
    ? ((data.thisMonthTotal - data.lastMonthTotal) / data.lastMonthTotal) * 100
    : 0;

  const currentMonth = format(new Date(), "MMMM");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[#555] text-[13px]">Loading…</div>
      </div>
    );
  }

  const hasData = data && (data.accounts.length > 0 || data.recentTransactions.length > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center px-6">
        <div className="h-16 w-16 rounded-2xl border border-[#1e1e1e] bg-[#0e0e0e] flex items-center justify-center">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M4 6h12a4 4 0 0 1 0 8H4V6zm0 8h13a4 4 0 0 1 0 8H4v-8z" fill="#7c5cfc" opacity=".8"/>
          </svg>
        </div>
        <div>
          <h2 className="text-[14px] font-semibold text-[#f0f0f0] mb-1">Connect your accounts</h2>
          <p className="text-[13px] text-[#555] max-w-xs">
            Link your bank accounts and credit cards to start tracking spending automatically.
          </p>
        </div>
        <PlaidLinkButton onSuccess={fetchData} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-0.5">{currentMonth}</p>
          <h1 className="text-[24px] font-semibold text-[#f0f0f0] tracking-tight">Overview</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleSync} disabled={syncing}>
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing" : "Sync"}
          </Button>
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      </div>

      {/* ── Hero: spending number ── */}
      <div className="rounded-2xl border border-[#1e1e1e] bg-[#0e0e0e] px-6 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-2">Spent in {currentMonth}</p>
          <p className="text-[42px] font-semibold text-[#f0f0f0] tracking-tight num leading-none">
            {formatCurrency(data!.thisMonthTotal)}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            {monthChange > 0 ? (
              <>
                <TrendingUp className="h-3.5 w-3.5 text-[#f87171]" />
                <span className="text-[14px] text-[#f87171]">+{monthChange.toFixed(1)}% vs {format(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1), "MMMM")}</span>
              </>
            ) : monthChange < 0 ? (
              <>
                <TrendingDown className="h-3.5 w-3.5 text-[#34d399]" />
                <span className="text-[14px] text-[#34d399]">{monthChange.toFixed(1)}% vs {format(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1), "MMMM")}</span>
              </>
            ) : (
              <span className="text-[14px] text-[#666]">No prior month data</span>
            )}
          </div>
        </div>

        <div className="flex gap-6 sm:gap-10">
          <div>
            <p className="text-[13px] text-[#666] uppercase tracking-[0.1em] mb-1">Last Month</p>
            <p className="text-[24px] font-semibold text-[#555] num tracking-tight">{formatCurrency(data!.lastMonthTotal)}</p>
          </div>
          {data!.categoryBreakdown[0] && (
            <div>
              <p className="text-[13px] text-[#666] uppercase tracking-[0.1em] mb-1">Top Category</p>
              <p className="text-[24px] font-semibold num tracking-tight" style={{ color: data!.categoryBreakdown[0].color }}>
                {formatCurrency(data!.categoryBreakdown[0].total)}
              </p>
              <p className="text-[13px] text-[#555] mt-0.5">{data!.categoryBreakdown[0].icon} {data!.categoryBreakdown[0].name}</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Donut + legend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>By Category</CardTitle>
          </CardHeader>
          <CardContent>
            {data!.categoryBreakdown.length === 0 ? (
              <div className="h-[180px] flex items-center justify-center text-[#555] text-[13px]">No data yet</div>
            ) : (
              <div className="flex flex-col gap-4">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={data!.categoryBreakdown.slice(0, 7)}
                      cx="50%" cy="50%"
                      innerRadius={48} outerRadius={72}
                      dataKey="total" paddingAngle={3} strokeWidth={0}
                    >
                      {data!.categoryBreakdown.slice(0, 7).map((e, i) => (
                        <Cell key={i} fill={e.color} opacity={0.9} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val))}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: "#c0c0c0" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5">
                  {data!.categoryBreakdown.slice(0, 6).map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-[14px] text-[#666] truncate">{cat.name}</span>
                      </div>
                      <span className="text-[14px] text-[#c0c0c0] num shrink-0 ml-3">{formatCurrency(cat.total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly bar chart */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Monthly Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data!.monthlyTotals} margin={{ top: 4, right: 0, bottom: 0, left: -20 }} barSize={20}>
                <CartesianGrid vertical={false} stroke="#1a1a1a" strokeDasharray="0" />
                <XAxis dataKey="shortMonth" tick={{ fill: "#444", fontSize: 11, fontFamily: "Outfit" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#444", fontSize: 11, fontFamily: "Outfit" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(val) => [formatCurrency(Number(val)), "Spending"]}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: "#c0c0c0" }}
                  cursor={{ fill: "#1e1e1e" }}
                />
                <Bar dataKey="total" fill="#7c5cfc" radius={[4, 4, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ── Connected Accounts ── */}
      {data!.accounts.length > 0 && (
        <div>
          <p className="text-[13px] font-medium text-[#555] uppercase tracking-[0.12em] mb-3">Accounts</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {data!.accounts.map((acc) => (
              <div key={acc.id} className="rounded-xl border border-[#1e1e1e] bg-[#0e0e0e] px-4 py-3">
                <p className="text-[13px] text-[#666] truncate">{acc.item.institutionName ?? "Bank"}</p>
                <p className="text-[13px] text-[#d0d0d0] truncate mt-0.5 font-medium">{acc.name}</p>
                {acc.balance !== null && (
                  <p className="text-[13px] font-semibold text-[#f0f0f0] num mt-1">{formatCurrency(acc.balance)}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Recent Transactions ── */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1a1a1a] flex items-center justify-between">
          <p className="text-[13px] font-medium text-[#555] uppercase tracking-[0.1em]">Recent</p>
          <a href="/transactions" className="flex items-center gap-1 text-[14px] text-[#666] hover:text-[#7c5cfc] transition-colors">
            All transactions <ArrowRight className="h-3 w-3" />
          </a>
        </div>

        {data!.recentTransactions.length === 0 ? (
          <div className="py-12 text-center text-[#555] text-[13px]">No transactions yet</div>
        ) : (
          <div>
            {data!.recentTransactions.map((tx, i) => (
              <div
                key={tx.id}
                className="flex items-center justify-between px-5 py-3 hover:bg-[#0a0a0a] transition-colors"
                style={{ borderBottom: i < data!.recentTransactions.length - 1 ? "1px solid #111" : "none" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-[13px] shrink-0"
                    style={{
                      backgroundColor: tx.customCategory ? `${tx.customCategory.color}14` : "#141414",
                    }}
                  >
                    {tx.customCategory?.icon ?? "·"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] text-[#d0d0d0] truncate font-medium">
                      {tx.merchantName || tx.name}
                    </p>
                    <p className="text-[13px] text-[#666]">
                      {formatDate(tx.date)} · {tx.account.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  {tx.customCategory && (
                    <Badge color={tx.customCategory.color}>{tx.customCategory.name}</Badge>
                  )}
                  <span className={`text-[13px] font-medium num ${tx.amount < 0 ? "text-[#34d399]" : "text-[#d0d0d0]"}`}>
                    {tx.amount < 0 ? "+" : ""}{formatCurrency(Math.abs(tx.amount))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
