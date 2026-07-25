"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatCurrency, getCurrentMonthRange } from "@/lib/utils";
import { Plus, Pencil, Trash2, X, RefreshCw } from "lucide-react";

interface CategoryRule { id: string; matchType: string; matchValue: string; }
interface Category {
  id: string; name: string; color: string; icon: string;
  isDefault: boolean; rules: CategoryRule[];
}

const COLORS = [
  "#f97316","#22c55e","#3b82f6","#f59e0b","#a855f7",
  "#ef4444","#64748b","#06b6d4","#84cc16","#10b981",
  "#ec4899","#6b7280","#7c5cfc","#f43f5e","#0ea5e9",
];
const ICONS = ["🍽️","🛒","✈️","📦","🎬","❤️","⛽","📱","💡","💵","🛍️","💰","🏠","🎓","🚗","🎮","☕","🏋️","💊","🎁"];

export default function CategoriesPage() {
  const [categories,  setCategories]  = useState<Category[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [monthTotals, setMonthTotals] = useState<Record<string, number>>({});

  const router = useRouter();

  const [reApplying, setReApplying] = useState(false);
  const [reApplyResult, setReApplyResult] = useState<{ updated: number; total: number } | null>(null);

  const handleReApply = async () => {
    setReApplying(true);
    setReApplyResult(null);
    try {
      const res  = await fetch("/api/categories/re-apply", { method: "POST" });
      const data = await res.json();
      setReApplyResult({ updated: data.updated, total: data.total });
      fetchData();
    } finally { setReApplying(false); }
  };

  const [showAdd,    setShowAdd]    = useState(false);
  const [editCat,    setEditCat]    = useState<Category | null>(null);
  const [manageCat,  setManageCat]  = useState<Category | null>(null);

  const [newName,  setNewName]  = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newIcon,  setNewIcon]  = useState(ICONS[0]);
  const [newRuleType,  setNewRuleType]  = useState("merchant_name");
  const [newRuleValue, setNewRuleValue] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, txRes] = await Promise.all([
        fetch("/api/categories"),
        fetch(`/api/transactions?${new URLSearchParams({ ...getCurrentMonthRange(), limit: "1000" })}`),
      ]);
      const { categories: cats } = await catRes.json();
      const { transactions: txs } = await txRes.json();

      const totals: Record<string, number> = {};
      for (const tx of txs || []) {
        if (tx.customCategoryId && tx.amount > 0) {
          totals[tx.customCategoryId] = (totals[tx.customCategoryId] || 0) + tx.amount;
        }
      }
      setMonthTotals(totals);
      setCategories(cats || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const refreshManageCat = async (id: string) => {
    const res  = await fetch("/api/categories");
    const data = await res.json();
    const found = (data.categories || []).find((c: Category) => c.id === id);
    if (found) setManageCat(found);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor, icon: newIcon }),
    });
    setShowAdd(false); setNewName(""); setNewColor(COLORS[0]); setNewIcon(ICONS[0]);
    fetchData();
  };

  const handleEdit = async () => {
    if (!editCat || !newName.trim()) return;
    await fetch(`/api/categories/${editCat.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor, icon: newIcon }),
    });
    setEditCat(null); fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category? Transactions will move to Other.")) return;
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    fetchData();
  };

  const handleAddRule = async () => {
    if (!manageCat || !newRuleValue.trim()) return;
    await fetch(`/api/categories/${manageCat.id}/rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matchType: newRuleType, matchValue: newRuleValue.trim() }),
    });
    setNewRuleValue("");
    fetchData();
    refreshManageCat(manageCat.id);
  };

  const handleDeleteRule = async (ruleId: string) => {
    await fetch(`/api/rules/${ruleId}`, { method: "DELETE" });
    fetchData();
    if (manageCat) refreshManageCat(manageCat.id);
  };

  const openEdit = (cat: Category) => {
    setEditCat(cat); setNewName(cat.name); setNewColor(cat.color); setNewIcon(cat.icon);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-[#555] text-[13px]">Loading…</div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#666] uppercase tracking-[0.12em] mb-0.5">Organize</p>
          <h1 className="text-[24px] font-semibold text-[#f0f0f0] tracking-tight">Categories</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-col items-end gap-0.5">
            <Button variant="ghost" size="sm" onClick={handleReApply} disabled={reApplying}>
              <RefreshCw className={`h-3.5 w-3.5 ${reApplying ? "animate-spin" : ""}`} />
              {reApplying ? "Running…" : "Re-apply rules"}
            </Button>
            {reApplyResult && (
              <span className="text-[11px] text-[#555]">
                {reApplyResult.updated} of {reApplyResult.total} updated
              </span>
            )}
          </div>
          <Button onClick={() => { setShowAdd(true); setNewName(""); setNewColor(COLORS[0]); setNewIcon(ICONS[0]); }}>
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            onClick={() => router.push(`/transactions?categoryId=${cat.id}&preset=all`)}
            className="group relative rounded-xl border border-[#1e1e1e] bg-[#0e0e0e] p-4 hover:border-[#2a2a2a] transition-all cursor-pointer"
          >
            {/* Left accent bar */}
            <div
              className="absolute left-0 top-3 bottom-3 w-0.5 rounded-r-full"
              style={{ backgroundColor: cat.color }}
            />

            <div className="flex items-start justify-between gap-2 pl-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-[14px] shrink-0"
                  style={{ backgroundColor: `${cat.color}14` }}
                >
                  {cat.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#d0d0d0] truncate">{cat.name}</p>
                  <p className="text-[13px] text-[#666]">{cat.rules.length} rule{cat.rules.length !== 1 ? "s" : ""}</p>
                </div>
              </div>

              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button onClick={e => { e.stopPropagation(); openEdit(cat); }} className="p-1.5 rounded-md text-[#666] hover:text-[#888] hover:bg-[#141414] transition-colors">
                  <Pencil className="h-3 w-3" />
                </button>
                {!cat.isDefault && (
                  <button onClick={e => { e.stopPropagation(); handleDelete(cat.id); }} className="p-1.5 rounded-md text-[#666] hover:text-[#f87171] hover:bg-[#141414] transition-colors">
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="pl-3 mt-3 pt-3 border-t border-[#141414] flex items-center justify-between">
              <div>
                <p className="text-[14px] text-[#555] uppercase tracking-[0.1em]">This month</p>
                <p className="text-[14px] font-semibold num mt-0.5" style={{ color: monthTotals[cat.id] ? cat.color : "#2a2a2a" }}>
                  {monthTotals[cat.id] ? formatCurrency(monthTotals[cat.id]) : "—"}
                </p>
              </div>
              <button
                onClick={e => { e.stopPropagation(); setManageCat(cat); }}
                className="text-[13px] text-[#555] hover:text-[#7c5cfc] transition-colors"
              >
                Rules →
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── Add Category ── */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Category</DialogTitle></DialogHeader>
          <CategoryForm
            name={newName} color={newColor} icon={newIcon}
            onName={setNewName} onColor={setNewColor} onIcon={setNewIcon}
            onSubmit={handleCreate} submitLabel="Create"
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Category ── */}
      <Dialog open={!!editCat} onOpenChange={open => !open && setEditCat(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Category</DialogTitle></DialogHeader>
          <CategoryForm
            name={newName} color={newColor} icon={newIcon}
            onName={setNewName} onColor={setNewColor} onIcon={setNewIcon}
            onSubmit={handleEdit} submitLabel="Save"
          />
        </DialogContent>
      </Dialog>

      {/* ── Manage Rules ── */}
      <Dialog open={!!manageCat} onOpenChange={open => !open && setManageCat(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              <span className="mr-1.5">{manageCat?.icon}</span>{manageCat?.name} — Rules
            </DialogTitle>
          </DialogHeader>
          {manageCat && (
            <div className="space-y-4">
              <p className="text-[14px] text-[#666]">
                Auto-assign transactions during sync when they match these rules.
              </p>

              {manageCat.rules.length > 0 ? (
                <div className="space-y-1.5">
                  {manageCat.rules.map(rule => (
                    <div key={rule.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
                      <p className="text-[14px]">
                        <span className="text-[#666]">{rule.matchType.replace(/_/g, " ")}</span>
                        <span className="text-[#2a2a2a] mx-1">contains</span>
                        <span className="text-[#c0c0c0] font-medium">&ldquo;{rule.matchValue}&rdquo;</span>
                      </p>
                      <button onClick={() => handleDeleteRule(rule.id)} className="text-[#555] hover:text-[#f87171] transition-colors">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-[#555] text-[14px]">No rules yet</div>
              )}

              <div className="border-t border-[#1a1a1a] pt-4 space-y-2">
                <p className="text-[13px] text-[#666] uppercase tracking-[0.1em]">Add Rule</p>
                <div className="flex gap-2">
                  <Select value={newRuleType} onValueChange={setNewRuleType}>
                    <SelectTrigger className="w-40 shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="merchant_name">Merchant name</SelectItem>
                      <SelectItem value="plaid_category">Plaid category</SelectItem>
                      <SelectItem value="contains">Name contains</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Value to match…"
                    value={newRuleValue}
                    onChange={e => setNewRuleValue(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleAddRule()}
                  />
                  <Button onClick={handleAddRule} disabled={!newRuleValue.trim()}>Add</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ── Shared form for add/edit ── */
function CategoryForm({
  name, color, icon, onName, onColor, onIcon, onSubmit, submitLabel,
}: {
  name: string; color: string; icon: string;
  onName: (v: string) => void; onColor: (v: string) => void; onIcon: (v: string) => void;
  onSubmit: () => void; submitLabel: string;
}) {
  const COLORS_LIST = [
    "#f97316","#22c55e","#3b82f6","#f59e0b","#a855f7",
    "#ef4444","#64748b","#06b6d4","#84cc16","#10b981",
    "#ec4899","#6b7280","#7c5cfc","#f43f5e","#0ea5e9",
  ];
  const ICONS_LIST = ["🍽️","🛒","✈️","📦","🎬","❤️","⛽","📱","💡","💵","🛍️","💰","🏠","🎓","🚗","🎮","☕","🏋️","💊","🎁"];

  return (
    <div className="space-y-4">
      <div>
        <label className="text-[13px] text-[#666] uppercase tracking-[0.1em] block mb-1.5">Name</label>
        <Input
          placeholder="e.g. Coffee Shops"
          value={name}
          onChange={e => onName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && onSubmit()}
        />
      </div>

      <div>
        <label className="text-[13px] text-[#666] uppercase tracking-[0.1em] block mb-1.5">Icon</label>
        <div className="flex flex-wrap gap-1.5">
          {ICONS_LIST.map(i => (
            <button
              key={i}
              onClick={() => onIcon(i)}
              className={`h-8 w-8 text-[14px] rounded-lg transition-all ${icon === i ? "bg-[#7c5cfc20] ring-1 ring-[#7c5cfc]" : "hover:bg-[#141414]"}`}
            >
              {i}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-[13px] text-[#666] uppercase tracking-[0.1em] block mb-1.5">Color</label>
        <div className="flex flex-wrap gap-2">
          {COLORS_LIST.map(c => (
            <button
              key={c}
              onClick={() => onColor(c)}
              className={`h-6 w-6 rounded-full transition-transform ${color === c ? "scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#0e0e0e]" : "opacity-70 hover:opacity-100"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <Button className="w-full" onClick={onSubmit} disabled={!name.trim()}>
        {submitLabel}
      </Button>
    </div>
  );
}
