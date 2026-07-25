"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  format, subMonths, startOfMonth, endOfMonth,
  startOfWeek, endOfWeek, eachWeekOfInterval,
} from "date-fns";
import { Download } from "lucide-react";

interface Transaction {
  id: string; name: string; merchantName: string | null;
  amount: number; date: string;
  customCategory: { id: string; name: string; color: string; icon: string } | null;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: "10px",
  fontSize: "12px",
  color: "#c0c0c0",
};

export default function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const [transactions,  setTransactions]  = useState<Transaction[]>([]);
  const [monthlyData,   setMonthlyData]   = useState<Array<{ month: string; shortMonth: string; total: number }>>([]);
  const [loading,       setLoading]       = useState(true);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(new Date(), i);
    return { value: format(d, "yyyy-MM"), label: format(d, "MMMM yyyy") };
  });

  const fetchMonthlyData = useCallback(async () => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const d     = subMonths(new Date(), i);
      const start = format(startOfMonth(d), "yyyy-MM-dd");
      const end   = format(endOfMonth(d), "yyyy-MM-dd");
      const res   = await fetch(`/api/transactions?startDate=${start}&endDate=${end}&limit=1000`);
      const json  = await res.json();
      const total = (json.transactions || []).filter((t: Transaction) => t.amount > 0)
                                             .reduce((s: number, t: Transaction) => s + t.amount, 0);
      data.push({ month: format(d, "MMM yyyy"), shortMonth: format(d, "MMM"), total });
    }
    setMonthlyData(data);
  }, []);

  const fetchSelectedMonth = useCallback(async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split("-").map(Number);
      const d     = new Date(year, month - 1, 1);
      const start = format(startOfMonth(d), "yyyy-MM-dd");
      const end   = format(endOfMonth(d), "yyyy-MM-dd");
      const res   = await fetch(`/api/transactions?startDate=${start}&endDate=${end}&limit=1000`);
      const json  = await res.json();
      setTransactions((json.transactions || []).filter((t: Transaction) => t.amount > 0));
    } finally { setLoading(false); }
  }, [selectedMonth]);

  useEffect(() => { fetchMonthlyData(); }, [fetchMonthlyData]);
  useEffect(() => { fetchSelectedMonth(); }, [fetchSelectedMonth]);

  const categoryTotals = transactions.reduce<Record<string, { name: string; color: string; icon: string; total: number }>>((acc, tx) => {
    const key = tx.customCategory?.id || "uncategorized";
    if (!acc[key]) acc[key] = { name: tx.customCategory?.name || "Uncategorized", color: tx.customCategory?.color || "#2a2a2a", icon: tx.customCategory?.icon || "💰", total: 0 };
    acc[key].total += tx.amount;
    return acc;
  }, {});

  const sortedCategories = Object.values(categoryTotals).sort((a, b) => b.total - a.total);
  const grandTotal = transactions.reduce((s, t) => s + t.amount, 0);

  const [year, month] = selectedMonth.split("-").map(Number);
  const monthStart = startOfMonth(new Date(year, month - 1, 1));
  const monthEnd   = endOfMonth(monthStart);
  const weeks      = eachWeekOfInterval({ start: monthStart, end: monthEnd }, { weekStartsOn: 0 });
  const weeklyData = weeks.map(weekStart => {
    const weekEnd  = endOfWeek(weekStart, { weekStartsOn: 0 });
    const weekTxns = transactions.filter(tx =>
      tx.date >= format(weekStart, "yyyy-MM-dd") && tx.date <= format(weekEnd, "yyyy-MM-dd")
    );
    return {
      week:  `${format(weekStart, "MMM d")}`,
      total: weekTxns.reduce((s, t) => s + t.amount, 0),
    };
  });

  const handleExportCSV = () => {
    const rows = [
      ["Date", "Merchant", "Amount", "Category"],
      ...transactions.map(tx => [tx.date, tx.merchantName || tx.name, tx.amount.toFixed(2), tx.customCategory?.name || "Uncategorized"]),
    ];
    const csv  = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement("a"), { href: url, download: `transactions-${selectedMonth}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedMonthLabel = months.find(m => m.value === selectedMonth)?.label ?? selectedMonth;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-0.5">Analysis</p>
          <h1 className="text-[24px] font-semibold text-[#f0f0f0] tracking-tight">Reports</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* 6-month bar chart */}
      <Card>
        <CardHeader><CardTitle>6-Month Spending</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyData} margin={{ top: 4, right: 0, bottom: 0, left: -20 }} barSize={22}>
              <CartesianGrid vertical={false} stroke="#1a1a1a" />
              <XAxis dataKey="shortMonth" tick={{ fill: "#444", fontSize: 11, fontFamily: "Outfit" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#444", fontSize: 11, fontFamily: "Outfit" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(val) => [formatCurrency(Number(val)), "Spending"]} contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1a1a1a" }} />
              <Bar dataKey="total" fill="#7c5cfc" radius={[4, 4, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {loading ? (
        <div className="py-16 text-center text-[#555] text-[13px]">Loading…</div>
      ) : (
        <>
          {/* Category breakdown + Weekly */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            <Card>
              <CardHeader><CardTitle>Category Breakdown — {selectedMonthLabel}</CardTitle></CardHeader>
              <CardContent>
                {sortedCategories.length === 0 ? (
                  <div className="py-8 text-center text-[#555] text-[13px]">No data for this month</div>
                ) : (
                  <div className="space-y-3">
                    {sortedCategories.map((cat, i) => {
                      const pct = grandTotal > 0 ? (cat.total / grandTotal) * 100 : 0;
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[13px] text-[#c0c0c0]">{cat.icon} {cat.name}</span>
                            <div className="flex items-center gap-2.5">
                              <span className="text-[13px] text-[#666] num">{pct.toFixed(0)}%</span>
                              <span className="text-[13px] font-medium text-[#d0d0d0] num">{formatCurrency(cat.total)}</span>
                            </div>
                          </div>
                          <div className="h-1 bg-[#141414] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: cat.color, opacity: 0.8 }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div className="pt-3 border-t border-[#141414] flex justify-between">
                      <span className="text-[14px] text-[#666]">Total</span>
                      <span className="text-[14px] font-bold text-[#f0f0f0] num">{formatCurrency(grandTotal)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Week by Week</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={weeklyData} margin={{ top: 4, right: 0, bottom: 0, left: -20 }} barSize={18}>
                    <CartesianGrid vertical={false} stroke="#1a1a1a" />
                    <XAxis dataKey="week" tick={{ fill: "#444", fontSize: 10, fontFamily: "Outfit" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#444", fontSize: 11, fontFamily: "Outfit" }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                    <Tooltip formatter={(val) => [formatCurrency(Number(val)), "Spending"]} contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1a1a1a" }} />
                    <Bar dataKey="total" fill="#a855f7" radius={[4, 4, 0, 0]} opacity={0.8} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Transaction list */}
          <Card className="p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#141414]">
              <p className="text-[13px] font-medium text-[#555] uppercase tracking-[0.1em]">
                All Transactions — {selectedMonthLabel}
              </p>
            </div>
            {transactions.length === 0 ? (
              <div className="py-12 text-center text-[#555] text-[13px]">No transactions this month</div>
            ) : (
              <>
                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2 border-b border-[#0f0f0f]">
                  {["Merchant","Category","Date","Amount"].map((h, i) => (
                    <span key={h} className={`text-[14px] text-[#555] uppercase tracking-[0.12em] font-medium ${i === 3 ? "text-right" : ""}`}>{h}</span>
                  ))}
                </div>
                {transactions.map((tx, i) => (
                  <div
                    key={tx.id}
                    className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2.5 items-center"
                    style={{ borderBottom: i < transactions.length - 1 ? "1px solid #0f0f0f" : "none" }}
                  >
                    <span className="text-[13px] text-[#c0c0c0] truncate">{tx.merchantName || tx.name}</span>
                    <span className="text-[13px] text-[#666]">
                      {tx.customCategory ? `${tx.customCategory.icon} ${tx.customCategory.name}` : "—"}
                    </span>
                    <span className="text-[14px] text-[#666] whitespace-nowrap">{tx.date}</span>
                    <span className="text-[13px] font-medium text-[#d0d0d0] num text-right">{formatCurrency(tx.amount)}</span>
                  </div>
                ))}
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
