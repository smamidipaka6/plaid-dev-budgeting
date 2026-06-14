"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  format,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachWeekOfInterval,
} from "date-fns";
import { Download } from "lucide-react";

interface Transaction {
  id: string;
  name: string;
  merchantName: string | null;
  amount: number;
  date: string;
  customCategory: { id: string; name: string; color: string; icon: string } | null;
}

export default function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState(() =>
    format(new Date(), "yyyy-MM")
  );
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyData, setMonthlyData] = useState<
    Array<{ month: string; total: number }>
  >([]);
  const [loading, setLoading] = useState(true);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(new Date(), i);
    return { value: format(d, "yyyy-MM"), label: format(d, "MMMM yyyy") };
  });

  const fetchMonthlyData = useCallback(async () => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const startDate = format(startOfMonth(d), "yyyy-MM-dd");
      const endDate = format(endOfMonth(d), "yyyy-MM-dd");

      const res = await fetch(
        `/api/transactions?startDate=${startDate}&endDate=${endDate}&limit=1000`
      );
      const json = await res.json();
      const total = (json.transactions || [])
        .filter((t: Transaction) => t.amount > 0)
        .reduce((s: number, t: Transaction) => s + t.amount, 0);

      data.push({ month: format(d, "MMM yyyy"), shortMonth: format(d, "MMM"), total });
    }
    setMonthlyData(data);
  }, []);

  const fetchSelectedMonth = useCallback(async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split("-").map(Number);
      const d = new Date(year, month - 1, 1);
      const startDate = format(startOfMonth(d), "yyyy-MM-dd");
      const endDate = format(endOfMonth(d), "yyyy-MM-dd");

      const res = await fetch(
        `/api/transactions?startDate=${startDate}&endDate=${endDate}&limit=1000`
      );
      const json = await res.json();
      setTransactions(
        (json.transactions || []).filter((t: Transaction) => t.amount > 0)
      );
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    fetchMonthlyData();
  }, [fetchMonthlyData]);

  useEffect(() => {
    fetchSelectedMonth();
  }, [fetchSelectedMonth]);

  // Category breakdown for selected month
  const categoryTotals = transactions.reduce<
    Record<string, { name: string; color: string; icon: string; total: number }>
  >((acc, tx) => {
    const key = tx.customCategory?.id || "uncategorized";
    if (!acc[key]) {
      acc[key] = {
        name: tx.customCategory?.name || "Uncategorized",
        color: tx.customCategory?.color || "#6b7280",
        icon: tx.customCategory?.icon || "💰",
        total: 0,
      };
    }
    acc[key].total += tx.amount;
    return acc;
  }, {});

  const sortedCategories = Object.values(categoryTotals).sort(
    (a, b) => b.total - a.total
  );
  const grandTotal = transactions.reduce((s, t) => s + t.amount, 0);

  // Weekly breakdown
  const [year, month] = selectedMonth.split("-").map(Number);
  const monthStart = startOfMonth(new Date(year, month - 1, 1));
  const monthEnd = endOfMonth(monthStart);

  const weeks = eachWeekOfInterval(
    { start: monthStart, end: monthEnd },
    { weekStartsOn: 0 }
  );

  const weeklyData = weeks.map((weekStart) => {
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 });
    const weekTxns = transactions.filter((tx) => {
      const d = tx.date;
      return d >= format(weekStart, "yyyy-MM-dd") && d <= format(weekEnd, "yyyy-MM-dd");
    });
    return {
      week: `${format(weekStart, "MMM d")}–${format(weekEnd, "d")}`,
      total: weekTxns.reduce((s, t) => s + t.amount, 0),
    };
  });

  const handleExportCSV = () => {
    const rows = [
      ["Date", "Merchant", "Amount", "Category"],
      ...transactions.map((tx) => [
        tx.date,
        tx.merchantName || tx.name,
        tx.amount.toFixed(2),
        tx.customCategory?.name || "Uncategorized",
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transactions-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-sm text-[#94a3b8] mt-0.5">Spending analysis</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* 6-month bar chart */}
      <Card>
        <CardHeader>
          <CardTitle>Last 6 Months</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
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

      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#94a3b8]">Loading...</div>
      ) : (
        <>
          {/* Category breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Category Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {sortedCategories.length === 0 ? (
                  <div className="text-center py-8 text-[#94a3b8] text-sm">No data for this month</div>
                ) : (
                  <div className="space-y-3">
                    {sortedCategories.map((cat, i) => {
                      const pct = grandTotal > 0 ? (cat.total / grandTotal) * 100 : 0;
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-[#e2e8f0]">
                              {cat.icon} {cat.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#64748b]">
                                {pct.toFixed(0)}%
                              </span>
                              <span className="text-sm font-medium text-[#e2e8f0]">
                                {formatCurrency(cat.total)}
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 bg-[#2d3748] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${pct}%`, backgroundColor: cat.color }}
                            />
                          </div>
                        </div>
                      );
                    })}

                    <div className="pt-3 border-t border-[#2d3748] flex justify-between">
                      <span className="text-sm text-[#94a3b8]">Total</span>
                      <span className="text-sm font-bold text-white">
                        {formatCurrency(grandTotal)}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Weekly breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Week by Week</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={weeklyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                    <XAxis
                      dataKey="week"
                      tick={{ fill: "#94a3b8", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val)), "Spending"]}
                      contentStyle={{
                        backgroundColor: "#1a1f2e",
                        border: "1px solid #2d3748",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="total" fill="#a855f7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Transaction table for month */}
          <Card>
            <CardHeader>
              <CardTitle>All Transactions — {months.find((m) => m.value === selectedMonth)?.label}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {transactions.length === 0 ? (
                <div className="text-center py-12 text-[#94a3b8] text-sm">No transactions this month</div>
              ) : (
                <>
                  <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-2.5 border-b border-[#2d3748] text-xs font-medium text-[#64748b] uppercase tracking-wide">
                    <span>Merchant</span>
                    <span>Category</span>
                    <span>Date</span>
                    <span className="text-right">Amount</span>
                  </div>
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-2.5 items-center border-b border-[#1e2538] last:border-0"
                    >
                      <span className="text-sm text-[#e2e8f0] truncate">
                        {tx.merchantName || tx.name}
                      </span>
                      <span className="text-xs text-[#64748b]">
                        {tx.customCategory
                          ? `${tx.customCategory.icon} ${tx.customCategory.name}`
                          : "—"}
                      </span>
                      <span className="text-sm text-[#94a3b8] whitespace-nowrap">{tx.date}</span>
                      <span className="text-sm font-medium text-[#e2e8f0] text-right">
                        {formatCurrency(tx.amount)}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
