"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDateLong } from "@/lib/utils";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface Transaction {
  id: string;
  name: string;
  merchantName: string | null;
  amount: number;
  date: string;
  pending: boolean;
  customCategory: { id: string; name: string; color: string; icon: string } | null;
  account: { id: string; name: string; item: { institutionName: string | null } };
}

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

const PRESETS = [
  { label: "This month", value: "this_month" },
  { label: "Last month", value: "last_month" },
  { label: "This week", value: "this_week" },
  { label: "Last 3 months", value: "3_months" },
  { label: "All time", value: "all" },
];

function getPresetDates(preset: string): { startDate?: string; endDate?: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];

  if (preset === "this_month") {
    return {
      startDate: fmt(new Date(now.getFullYear(), now.getMonth(), 1)),
      endDate: fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    };
  }
  if (preset === "last_month") {
    return {
      startDate: fmt(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      endDate: fmt(new Date(now.getFullYear(), now.getMonth(), 0)),
    };
  }
  if (preset === "this_week") {
    const day = now.getDay();
    const start = new Date(now);
    start.setDate(now.getDate() - day);
    return { startDate: fmt(start), endDate: fmt(now) };
  }
  if (preset === "3_months") {
    const start = new Date(now);
    start.setMonth(now.getMonth() - 3);
    return { startDate: fmt(start), endDate: fmt(now) };
  }
  return {};
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 50;

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [preset, setPreset] = useState("this_month");
  const [filterCategory, setFilterCategory] = useState("");

  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [createRuleFor, setCreateRuleFor] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, preset, filterCategory]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const dates = getPresetDates(preset);
      const params = new URLSearchParams();
      if (dates.startDate) params.set("startDate", dates.startDate);
      if (dates.endDate) params.set("endDate", dates.endDate);
      if (filterCategory) params.set("categoryId", filterCategory);
      if (debouncedSearch) params.set("search", debouncedSearch);
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(`/api/transactions?${params}`);
      const data = await res.json();
      setTransactions(data.transactions || []);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [preset, filterCategory, debouncedSearch, page]);

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(data.categories || []);
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleCategoryChange = async (txId: string, catId: string) => {
    await fetch(`/api/transactions/${txId}/category`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId: catId === "none" ? null : catId }),
    });
    fetchTransactions();

    if (editTx && catId !== "none") {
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
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <p className="text-sm text-[#94a3b8] mt-0.5">{total} transactions</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94a3b8]" />
          <Input
            className="pl-9"
            placeholder="Search merchants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={preset} onValueChange={setPreset}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterCategory || "_all"} onValueChange={(v) => setFilterCategory(v === "_all" ? "" : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">All categories</SelectItem>
            <SelectItem value="uncategorized">Uncategorized</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.icon} {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-[#94a3b8]">Loading...</div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-center">
              <div className="text-3xl">🔍</div>
              <p className="text-[#94a3b8]">No transactions found</p>
            </div>
          ) : (
            <>
              {/* Table header */}
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-2.5 border-b border-[#2d3748] text-xs font-medium text-[#64748b] uppercase tracking-wide">
                <span>Merchant</span>
                <span>Category</span>
                <span>Date</span>
                <span className="text-right">Amount</span>
              </div>

              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-3 items-center border-b border-[#1e2538] last:border-0 hover:bg-[#1e2538]/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#e2e8f0] truncate">
                      {tx.merchantName || tx.name}
                      {tx.pending && (
                        <span className="ml-2 text-xs text-[#94a3b8]">(pending)</span>
                      )}
                    </div>
                    <div className="text-xs text-[#64748b] truncate">
                      {tx.account.item.institutionName || tx.account.name}
                    </div>
                  </div>

                  <div>
                    <button
                      onClick={() => {
                        setEditTx(tx);
                        setSelectedCatId(tx.customCategory?.id || "none");
                        setCreateRuleFor(null);
                      }}
                      className="group"
                    >
                      {tx.customCategory ? (
                        <Badge color={tx.customCategory.color}>
                          {tx.customCategory.icon} {tx.customCategory.name}
                        </Badge>
                      ) : (
                        <span className="text-xs text-[#64748b] group-hover:text-[#94a3b8] transition-colors">
                          + Add category
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="text-sm text-[#94a3b8] whitespace-nowrap">
                    {formatDateLong(tx.date)}
                  </div>

                  <div
                    className={`text-sm font-semibold text-right whitespace-nowrap ${
                      tx.amount < 0 ? "text-green-400" : "text-[#e2e8f0]"
                    }`}
                  >
                    {tx.amount < 0 ? "+" : ""}
                    {formatCurrency(Math.abs(tx.amount))}
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-[#2d3748]">
                  <span className="text-xs text-[#64748b]">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Category edit dialog */}
      <Dialog open={!!editTx} onOpenChange={(open) => !open && setEditTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Category</DialogTitle>
          </DialogHeader>
          {editTx && (
            <div className="space-y-4">
              <div>
                <div className="text-sm font-medium text-[#e2e8f0]">
                  {editTx.merchantName || editTx.name}
                </div>
                <div className="text-xs text-[#64748b] mt-0.5">
                  {formatDateLong(editTx.date)} · {formatCurrency(Math.abs(editTx.amount))}
                </div>
              </div>

              <Select
                value={selectedCatId}
                onValueChange={setSelectedCatId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                className="w-full"
                onClick={() => handleCategoryChange(editTx.id, selectedCatId)}
              >
                Save
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create rule prompt */}
      <Dialog open={!!createRuleFor} onOpenChange={(open) => !open && setCreateRuleFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Auto-Rule?</DialogTitle>
          </DialogHeader>
          {editTx && createRuleFor && (
            <div className="space-y-4">
              <p className="text-sm text-[#94a3b8]">
                Always assign &quot;{editTx.merchantName || editTx.name}&quot; to this category?
              </p>
              <div className="flex gap-3">
                <Button
                  className="flex-1"
                  onClick={() =>
                    handleCreateRule(
                      createRuleFor,
                      (editTx.merchantName || editTx.name).toLowerCase()
                    )
                  }
                >
                  Yes, create rule
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setCreateRuleFor(null)}>
                  No thanks
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
