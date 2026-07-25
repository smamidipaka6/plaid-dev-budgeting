"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  SelectGroup, SelectLabel, SelectSeparator,
} from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDateLong } from "@/lib/utils";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface Transaction {
  id: string; name: string; merchantName: string | null;
  amount: number; date: string; pending: boolean;
  plaidCategory: string | null;
  customCategory: { id: string; name: string; color: string; icon: string } | null;
  account: { id: string; name: string; item: { institutionName: string | null } };
}

function formatPlaidCategory(raw: string): string {
  return raw.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
interface Category { id: string; name: string; color: string; icon: string; }
interface AccountOption {
  id: string; name: string; mask: string | null;
  institutionName: string | null; subtype: string | null;
}

const PRESETS = [
  { label: "This month",    value: "this_month" },
  { label: "Last month",    value: "last_month" },
  { label: "This week",     value: "this_week" },
  { label: "Last 3 months", value: "3_months" },
  { label: "All time",      value: "all" },
];

function buildMonthOptions() {
  const now = new Date();
  return Array.from({ length: 13 }, (_, i) => {
    const d = subMonths(now, i);
    return { label: format(d, "MMMM yyyy"), value: `month_${format(d, "yyyy-MM")}` };
  });
}
const MONTH_OPTIONS = buildMonthOptions();

function getPresetDates(preset: string) {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];
  if (preset === "this_month") return {
    startDate: fmt(new Date(now.getFullYear(), now.getMonth(), 1)),
    endDate:   fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
  if (preset === "last_month") return {
    startDate: fmt(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    endDate:   fmt(new Date(now.getFullYear(), now.getMonth(), 0)),
  };
  if (preset === "this_week") {
    const start = new Date(now); start.setDate(now.getDate() - now.getDay());
    return { startDate: fmt(start), endDate: fmt(now) };
  }
  if (preset === "3_months") {
    const start = new Date(now); start.setMonth(now.getMonth() - 3);
    return { startDate: fmt(start), endDate: fmt(now) };
  }
  if (preset.startsWith("month_")) {
    const [year, month] = preset.slice(6).split("-").map(Number);
    const d = new Date(year, month - 1, 1);
    return { startDate: fmt(startOfMonth(d)), endDate: fmt(endOfMonth(d)) };
  }
  return {};
}

export default function TransactionsPage() {
  const searchParams = useSearchParams();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories,   setCategories]   = useState<Category[]>([]);
  const [accounts,     setAccounts]     = useState<AccountOption[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 50;

  const [search,          setSearch]          = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [preset,          setPreset]          = useState(() => searchParams.get("preset") || "this_month");
  const [filterCategory,  setFilterCategory]  = useState(() => searchParams.get("categoryId") || "");
  const [filterAccount,   setFilterAccount]   = useState<string[]>([]);

  const [stats, setStats] = useState<{
    totalSpent: number; avgExpense: number; largestCharge: number;
    expenseCount: number; totalCredits: number; creditCount: number;
  } | null>(null);

  const [editTx,         setEditTx]         = useState<Transaction | null>(null);
  const [selectedCatId,  setSelectedCatId]  = useState("");
  const [createRuleFor,  setCreateRuleFor]  = useState<string | null>(null);
  const [pendingRuleTx,  setPendingRuleTx]  = useState<Transaction | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setPage(1); }, [debouncedSearch, preset, filterCategory, filterAccount.join(",")]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const dates = getPresetDates(preset);
      const p = new URLSearchParams();
      if (dates.startDate)   p.set("startDate",  dates.startDate);
      if (dates.endDate)     p.set("endDate",    dates.endDate);
      if (filterCategory)    p.set("categoryId", filterCategory);
      filterAccount.forEach(id => p.append("accountId", id));
      if (debouncedSearch)   p.set("search",     debouncedSearch);
      p.set("page", String(page));
      p.set("limit", String(limit));
      const res  = await fetch(`/api/transactions?${p}`);
      const data = await res.json();
      setTransactions(data.transactions || []);
      setTotal(data.total || 0);
      setStats(data.stats ?? null);
    } finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, filterCategory, filterAccount.join(","), debouncedSearch, page]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);
  useEffect(() => {
    fetch("/api/categories").then(r => r.json()).then(d => setCategories(d.categories || []));
    fetch("/api/accounts").then(r => r.json()).then(d => {
      const flat: AccountOption[] = (d.items || []).flatMap((item: any) =>
        item.accounts.map((acc: any) => ({
          id: acc.id,
          name: acc.name,
          mask: acc.mask,
          subtype: acc.subtype,
          institutionName: item.institutionName,
        }))
      );
      setAccounts(flat);
    });
  }, []);

  const handleCategoryChange = async (txId: string, catId: string) => {
    await fetch(`/api/transactions/${txId}/category`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId: catId === "none" ? null : catId }),
    });
    fetchTransactions();
    if (editTx && catId !== "none") {
      setPendingRuleTx(editTx);
      setCreateRuleFor(catId);
    }
    setEditTx(null);
  };

  const handleCreateRule = async (categoryId: string, merchant: string) => {
    await fetch(`/api/categories/${categoryId}/rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matchType: "merchant_name", matchValue: merchant }),
    });
    setCreateRuleFor(null);
    setPendingRuleTx(null);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-0.5">History</p>
          <h1 className="text-[24px] font-semibold text-[#f0f0f0] tracking-tight">Transactions</h1>
        </div>
        <div className="text-[14px] text-[#666] num pt-1">{total.toLocaleString()} records</div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#555]" />
          <Input className="pl-8" placeholder="Search merchants…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <Select value={preset} onValueChange={setPreset}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {PRESETS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>Month</SelectLabel>
              {MONTH_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select value={filterCategory || "_all"} onValueChange={v => setFilterCategory(v === "_all" ? "" : v)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">All categories</SelectItem>
            <SelectItem value="uncategorized">Uncategorized</SelectItem>
            {categories.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {accounts.length > 0 && (
          <MultiSelect
            className="w-44"
            placeholder="All accounts"
            options={accounts.map(acc => ({
              value: acc.id,
              label: `${acc.institutionName ? `${acc.institutionName} — ` : ""}${acc.name}${acc.mask ? ` ••${acc.mask}` : ""}`,
            }))}
            selected={filterAccount}
            onChange={setFilterAccount}
          />
        )}
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: "Total spent",    value: formatCurrency(stats.totalSpent),    sub: `${stats.expenseCount} charges` },
            { label: "Avg charge",     value: formatCurrency(stats.avgExpense),    sub: "per transaction" },
            { label: "Largest charge", value: formatCurrency(stats.largestCharge), sub: "single expense" },
            { label: "Credits",        value: formatCurrency(stats.totalCredits),  sub: `${stats.creditCount} refunds / payments`, muted: true },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-[#1a1a1a] bg-[#0e0e0e] px-4 py-3">
              <p className="text-[11px] font-medium text-[#444] uppercase tracking-[0.1em] mb-1">{s.label}</p>
              <p className={`text-[17px] font-semibold num tracking-tight ${s.muted ? "text-[#34d399]" : "text-[#f0f0f0]"}`}>{s.value}</p>
              <p className="text-[11px] text-[#444] mt-0.5">{s.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        {/* Column headers */}
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-[#141414]">
          {["Merchant", "Category", "Date", "Amount"].map((h, i) => (
            <span key={h} className={`text-[14px] font-medium text-[#555] uppercase tracking-[0.12em] ${i === 3 ? "text-right" : ""}`}>{h}</span>
          ))}
        </div>

        {loading ? (
          <div className="py-16 text-center text-[#555] text-[13px]">Loading…</div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-[#555] text-[13px]">No transactions found</p>
          </div>
        ) : (
          <>
            {transactions.map((tx, i) => (
              <div
                key={tx.id}
                className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 items-center hover:bg-[#0a0a0a] transition-colors cursor-default"
                style={{ borderBottom: i < transactions.length - 1 ? "1px solid #0f0f0f" : "none" }}
              >
                {/* Merchant */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[13px] shrink-0"
                    style={{ backgroundColor: tx.customCategory ? `${tx.customCategory.color}14` : "#111" }}
                  >
                    {tx.customCategory?.icon ?? "·"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] text-[#d0d0d0] font-medium truncate">
                      {tx.merchantName || tx.name}
                      {tx.pending && <span className="ml-1.5 text-[14px] text-[#444] font-normal">pending</span>}
                    </p>
                    <p className="text-[13px] text-[#666] truncate">{tx.account.item.institutionName || tx.account.name}</p>
                  </div>
                </div>

                {/* Category — click to edit */}
                <button
                  onClick={() => { setEditTx(tx); setSelectedCatId(tx.customCategory?.id || "none"); setCreateRuleFor(null); }}
                  className="group flex flex-col items-end gap-0.5"
                >
                  {tx.customCategory ? (
                    <Badge color={tx.customCategory.color}>
                      {tx.customCategory.icon} {tx.customCategory.name}
                    </Badge>
                  ) : (
                    <span className="text-[13px] text-[#555] group-hover:text-[#888] transition-colors">+ assign</span>
                  )}
                  {tx.plaidCategory && (
                    <span className="text-[11px] text-[#666] font-mono tracking-wide">
                      {formatPlaidCategory(tx.plaidCategory)} (Plaid)
                    </span>
                  )}
                </button>

                {/* Date */}
                <span className="text-[14px] text-[#666] whitespace-nowrap">{formatDateLong(tx.date)}</span>

                {/* Amount */}
                <span className={`text-[13px] font-medium num text-right whitespace-nowrap ${tx.amount < 0 ? "text-[#34d399]" : "text-[#d0d0d0]"}`}>
                  {tx.amount < 0 ? "+" : ""}{formatCurrency(Math.abs(tx.amount))}
                </span>
              </div>
            ))}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-[#141414]">
                <span className="text-[13px] text-[#666]">Page {page} of {totalPages}</span>
                <div className="flex gap-1.5">
                  <Button variant="outline" size="icon" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Category edit dialog */}
      <Dialog open={!!editTx} onOpenChange={open => !open && setEditTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Category</DialogTitle>
          </DialogHeader>
          {editTx && (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#0a0a0a] border border-[#1e1e1e] px-4 py-3">
                <p className="text-[14px] font-medium text-[#f0f0f0]">{editTx.merchantName || editTx.name}</p>
                <p className="text-[14px] text-[#555] mt-0.5">{formatDateLong(editTx.date)} · {formatCurrency(Math.abs(editTx.amount))}</p>
              </div>
              <Select value={selectedCatId} onValueChange={setSelectedCatId}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button className="w-full" onClick={() => handleCategoryChange(editTx.id, selectedCatId)}>
                Save
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create rule prompt */}
      <Dialog open={!!createRuleFor} onOpenChange={open => { if (!open) { setCreateRuleFor(null); setPendingRuleTx(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create auto-rule?</DialogTitle>
          </DialogHeader>
          {pendingRuleTx && createRuleFor && (
            <div className="space-y-4">
              <p className="text-[13px] text-[#666]">
                Always categorize <span className="text-[#d0d0d0]">&ldquo;{pendingRuleTx.merchantName || pendingRuleTx.name}&rdquo;</span> the same way?
              </p>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => handleCreateRule(createRuleFor, (pendingRuleTx.merchantName || pendingRuleTx.name).toLowerCase())}>
                  Create rule
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => { setCreateRuleFor(null); setPendingRuleTx(null); }}>
                  Skip
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
