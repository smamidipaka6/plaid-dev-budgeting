"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlaidLinkButton } from "@/components/PlaidLink";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface DashboardData {
  thisMonthTotal: number;
  lastMonthTotal: number;
  categoryBreakdown: Array<{
    id: string;
    name: string;
    color: string;
    icon: string;
    total: number;
  }>;
  recentTransactions: Array<{
    id: string;
    name: string;
    merchantName: string | null;
    amount: number;
    date: string;
    customCategory: { name: string; color: string; icon: string } | null;
    account: { name: string; item: { institutionName: string | null } };
  }>;
  monthlyTotals: Array<{ month: string; shortMonth: string; total: number }>;
  accounts: Array<{
    id: string;
    name: string;
    balance: number | null;
    item: { institutionName: string | null };
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/plaid/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await fetchData();
    } finally {
      setSyncing(false);
    }
  };

  const monthChange = data
    ? data.lastMonthTotal > 0
      ? ((data.thisMonthTotal - data.lastMonthTotal) / data.lastMonthTotal) * 100
      : 0
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-[#94a3b8]">Loading...</div>
      </div>
    );
  }

  const hasData = data && (data.accounts.length > 0 || data.recentTransactions.length > 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-[#94a3b8] mt-0.5">Your spending this month</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync Now"}
          </Button>
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="text-5xl">💳</div>
          <h2 className="text-xl font-semibold text-white">No accounts connected</h2>
          <p className="text-[#94a3b8] max-w-md">
            Connect your bank accounts or credit cards to start tracking your spending automatically.
          </p>
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>This Month</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">
                  {formatCurrency(data!.thisMonthTotal)}
                </div>
                <div className="flex items-center gap-1 mt-1 text-sm">
                  {monthChange > 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-red-400" />
                      <span className="text-red-400">+{monthChange.toFixed(1)}% vs last month</span>
                    </>
                  ) : monthChange < 0 ? (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-green-400" />
                      <span className="text-green-400">{monthChange.toFixed(1)}% vs last month</span>
                    </>
                  ) : (
                    <>
                      <Minus className="h-3.5 w-3.5 text-[#94a3b8]" />
                      <span className="text-[#94a3b8]">Same as last month</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Last Month</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">
                  {formatCurrency(data!.lastMonthTotal)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Category</CardTitle>
              </CardHeader>
              <CardContent>
                {data!.categoryBreakdown[0] ? (
                  <>
                    <div className="text-3xl font-bold text-white">
                      {formatCurrency(data!.categoryBreakdown[0].total)}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-[#94a3b8]">
                      <span>{data!.categoryBreakdown[0].icon}</span>
                      <span>{data!.categoryBreakdown[0].name}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-[#94a3b8] text-sm">No data yet</div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Spending by Category</CardTitle>
              </CardHeader>
              <CardContent>
                {data!.categoryBreakdown.length > 0 ? (
                  <div className="flex gap-4">
                    <ResponsiveContainer width="50%" height={200}>
                      <PieChart>
                        <Pie
                          data={data!.categoryBreakdown.slice(0, 8)}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          dataKey="total"
                          paddingAngle={2}
                        >
                          {data!.categoryBreakdown.slice(0, 8).map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) => formatCurrency(Number(val))}
                          contentStyle={{
                            backgroundColor: "#1a1f2e",
                            border: "1px solid #2d3748",
                            borderRadius: "8px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
                      {data!.categoryBreakdown.slice(0, 6).map((cat) => (
                        <div key={cat.id} className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="text-[#94a3b8] truncate">
                              {cat.icon} {cat.name}
                            </span>
                          </div>
                          <span className="text-[#e2e8f0] font-medium shrink-0">
                            {formatCurrency(cat.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-[#94a3b8] text-sm">
                    No spending data yet
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Spending</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={data!.monthlyTotals} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                    <XAxis
                      dataKey="shortMonth"
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val)), "Spending"]}
                      contentStyle={{
                        backgroundColor: "#1a1f2e",
                        border: "1px solid #2d3748",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle>Recent Transactions</CardTitle>
              <a href="/transactions" className="text-xs text-indigo-400 hover:text-indigo-300">
                View all →
              </a>
            </CardHeader>
            <CardContent>
              {data!.recentTransactions.length === 0 ? (
                <div className="text-center py-8 text-[#94a3b8] text-sm">No transactions yet</div>
              ) : (
                <div className="space-y-1">
                  {data!.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2.5 border-b border-[#1e2538] last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-sm shrink-0"
                          style={{
                            backgroundColor: tx.customCategory
                              ? `${tx.customCategory.color}20`
                              : "#2d374820",
                          }}
                        >
                          {tx.customCategory?.icon || "💳"}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#e2e8f0] truncate">
                            {tx.merchantName || tx.name}
                          </div>
                          <div className="text-xs text-[#64748b]">
                            {formatDate(tx.date)} · {tx.account.name}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        {tx.customCategory && (
                          <Badge color={tx.customCategory.color}>
                            {tx.customCategory.name}
                          </Badge>
                        )}
                        <span
                          className={`text-sm font-semibold ${
                            tx.amount < 0 ? "text-green-400" : "text-[#e2e8f0]"
                          }`}
                        >
                          {tx.amount < 0 ? "+" : ""}
                          {formatCurrency(Math.abs(tx.amount))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {data!.accounts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Connected Accounts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data!.accounts.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between py-2">
                      <div>
                        <div className="text-sm font-medium text-[#e2e8f0]">{acc.name}</div>
                        <div className="text-xs text-[#64748b]">
                          {acc.item.institutionName || "Unknown Institution"}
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
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
