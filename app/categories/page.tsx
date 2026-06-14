"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, getCurrentMonthRange } from "@/lib/utils";
import { Plus, Trash2, Pencil, X } from "lucide-react";

interface CategoryRule {
  id: string;
  matchType: string;
  matchValue: string;
}

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
  rules: CategoryRule[];
  _count?: { transactions: number };
  thisMonth?: number;
}

const COLORS = [
  "#f97316", "#22c55e", "#3b82f6", "#f59e0b", "#a855f7",
  "#ef4444", "#64748b", "#06b6d4", "#84cc16", "#10b981",
  "#ec4899", "#6b7280", "#6366f1",
];

const ICONS = ["🍽️","🛒","✈️","📦","🎬","❤️","⛽","📱","💡","💵","🛍️","💰","🏠","🎓","🚗","🎮","☕","🏋️","💊","🎁"];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthTotals, setMonthTotals] = useState<Record<string, number>>({});

  const [showAdd, setShowAdd] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [manageCat, setManageCat] = useState<Category | null>(null);

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newIcon, setNewIcon] = useState(ICONS[0]);

  const [newRuleType, setNewRuleType] = useState("merchant_name");
  const [newRuleValue, setNewRuleValue] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, txRes] = await Promise.all([
        fetch("/api/categories"),
        fetch(`/api/transactions?${new URLSearchParams({
          ...getCurrentMonthRange(),
          limit: "1000",
        })}`),
      ]);

      const catData = await catRes.json();
      const txData = await txRes.json();

      const totals: Record<string, number> = {};
      for (const tx of txData.transactions || []) {
        if (tx.customCategoryId && tx.amount > 0) {
          totals[tx.customCategoryId] = (totals[tx.customCategoryId] || 0) + tx.amount;
        }
      }
      setMonthTotals(totals);
      setCategories(catData.categories || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor, icon: newIcon }),
    });
    setShowAdd(false);
    setNewName("");
    setNewColor(COLORS[0]);
    setNewIcon(ICONS[0]);
    fetchData();
  };

  const handleEdit = async () => {
    if (!editCat || !newName.trim()) return;
    await fetch(`/api/categories/${editCat.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor, icon: newIcon }),
    });
    setEditCat(null);
    fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category? Transactions will be moved to Other.")) return;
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
    // Refresh manage cat rules
    const res = await fetch("/api/categories");
    const data = await res.json();
    const updated = data.categories?.find((c: Category) => c.id === manageCat.id);
    if (updated) setManageCat(updated);
  };

  const handleDeleteRule = async (ruleId: string) => {
    await fetch(`/api/rules/${ruleId}`, { method: "DELETE" });
    fetchData();
    if (manageCat) {
      const res = await fetch("/api/categories");
      const data = await res.json();
      const updated = data.categories?.find((c: Category) => c.id === manageCat.id);
      if (updated) setManageCat(updated);
    }
  };

  const openEdit = (cat: Category) => {
    setEditCat(cat);
    setNewName(cat.name);
    setNewColor(cat.color);
    setNewIcon(cat.icon);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-[#94a3b8]">
        Loading...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Categories</h1>
          <p className="text-sm text-[#94a3b8] mt-0.5">{categories.length} categories</p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Card key={cat.id} className="group hover:border-[#4a5568] transition-colors">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0"
                    style={{ backgroundColor: `${cat.color}20` }}
                  >
                    {cat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-[#e2e8f0] truncate">{cat.name}</div>
                    <div className="text-xs text-[#64748b]">
                      {cat.rules.length} rule{cat.rules.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => openEdit(cat)}
                    className="p-1.5 text-[#64748b] hover:text-[#94a3b8] hover:bg-[#2d3748] rounded transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {!cat.isDefault && (
                    <button
                      onClick={() => handleDelete(cat.id)}
                      className="p-1.5 text-[#64748b] hover:text-red-400 hover:bg-[#2d3748] rounded transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#2d3748] flex items-center justify-between">
                <div className="text-xs text-[#64748b]">This month</div>
                <div className="text-sm font-semibold" style={{ color: cat.color }}>
                  {monthTotals[cat.id] ? formatCurrency(monthTotals[cat.id]) : "—"}
                </div>
              </div>

              <button
                onClick={() => setManageCat(cat)}
                className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Manage rules →
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Category Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Name</label>
              <Input
                placeholder="e.g. Coffee Shops"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Icon</label>
              <div className="flex flex-wrap gap-2">
                {ICONS.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setNewIcon(icon)}
                    className={`h-9 w-9 text-xl rounded-lg transition-colors ${
                      newIcon === icon ? "bg-indigo-600/30 ring-1 ring-indigo-400" : "hover:bg-[#2d3748]"
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Color</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewColor(color)}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      newColor === color ? "scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#1a1f2e]" : ""
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <Button className="w-full" onClick={handleCreate} disabled={!newName.trim()}>
              Create Category
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog open={!!editCat} onOpenChange={(open) => !open && setEditCat(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleEdit()}
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Icon</label>
              <div className="flex flex-wrap gap-2">
                {ICONS.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setNewIcon(icon)}
                    className={`h-9 w-9 text-xl rounded-lg transition-colors ${
                      newIcon === icon ? "bg-indigo-600/30 ring-1 ring-indigo-400" : "hover:bg-[#2d3748]"
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] block mb-1.5">Color</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewColor(color)}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      newColor === color ? "scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#1a1f2e]" : ""
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <Button className="w-full" onClick={handleEdit} disabled={!newName.trim()}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Rules Dialog */}
      <Dialog open={!!manageCat} onOpenChange={(open) => !open && setManageCat(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {manageCat?.icon} {manageCat?.name} — Rules
            </DialogTitle>
          </DialogHeader>
          {manageCat && (
            <div className="space-y-4">
              <p className="text-xs text-[#94a3b8]">
                Rules auto-assign transactions to this category during sync.
              </p>

              {manageCat.rules.length > 0 ? (
                <div className="space-y-2">
                  {manageCat.rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0f1117] rounded-lg border border-[#2d3748]"
                    >
                      <div className="text-sm">
                        <span className="text-[#64748b]">{rule.matchType.replace(/_/g, " ")}</span>
                        <span className="text-[#94a3b8] mx-1">contains</span>
                        <span className="text-[#e2e8f0] font-medium">&quot;{rule.matchValue}&quot;</span>
                      </div>
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-[#64748b] hover:text-red-400 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-[#64748b] text-sm">No rules yet</div>
              )}

              <div className="border-t border-[#2d3748] pt-4 space-y-3">
                <div className="text-sm font-medium text-[#94a3b8]">Add Rule</div>
                <div className="flex gap-2">
                  <Select value={newRuleType} onValueChange={setNewRuleType}>
                    <SelectTrigger className="w-44 shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="merchant_name">Merchant name</SelectItem>
                      <SelectItem value="plaid_category">Plaid category</SelectItem>
                      <SelectItem value="contains">Name contains</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Value to match..."
                    value={newRuleValue}
                    onChange={(e) => setNewRuleValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddRule()}
                  />
                  <Button onClick={handleAddRule} disabled={!newRuleValue.trim()}>
                    Add
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
