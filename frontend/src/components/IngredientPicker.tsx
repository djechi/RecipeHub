"use client";

import { useEffect, useState } from "react";
import type { UsdaFood } from "@/lib/usdaIngredient";
import { API_BASE } from "@/lib/api";
import SearchInput from "@/components/SearchInput";
import { HiXMark } from "react-icons/hi2";

export type PantrySelection = UsdaFood;

type IngredientPickerProps = {
  selected: PantrySelection[];
  onChange: (items: PantrySelection[]) => void;
  compact?: boolean;
};

export default function IngredientPicker({
  selected,
  onChange,
  compact = false,
}: IngredientPickerProps) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<UsdaFood[]>([]);
  const [searching, setSearching] = useState(false);

  const selectedIds = new Set(selected.map((s) => s.id));

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `${API_BASE}/api/food/ingredients/search?q=${encodeURIComponent(q)}`,
        );
        const data = await res.json();
        setResults(
          (data.ingredients ?? []).map((i: UsdaFood) => ({
            ...i,
            source: "usda" as const,
          })),
        );
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  function toggle(item: UsdaFood) {
    if (selectedIds.has(item.id)) {
      onChange(selected.filter((s) => s.id !== item.id));
    } else {
      onChange([...selected, item]);
    }
  }

  return (
    <div
      className={`card-surface flex flex-col ${compact ? "max-h-[calc(100vh-8rem)]" : ""}`}
      style={{ background: "var(--gradient-card), var(--bg-card)" }}
    >
      <div className="p-4 border-b border-[var(--border)]">
        <h2 className="font-display font-semibold text-lg flex items-center gap-2">
          <span className="text-xl">🧺</span>
          Your ingredients
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Search USDA foods — we&apos;ll find recipes you can make
        </p>

        {selected.length > 0 && (
          <span className="inline-block mt-3 stat-pill stat-pill-serving">
            {selected.length} selected
          </span>
        )}
      </div>

      {selected.length > 0 && (
        <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap gap-1.5 max-h-28 overflow-y-auto scrollbar-thin">
          {selected.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggle(item)}
              className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition cursor-pointer"
            >
              {item.name}
              <HiXMark className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      )}

      <div className="p-3 border-b border-[var(--border)]">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search USDA (e.g. chicken, rice)…"
        />
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-1 min-h-[200px] max-h-[320px] lg:max-h-none">
        {search.trim().length < 2 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-6 px-2">
            Type at least 2 characters to search the USDA database
          </p>
        ) : searching ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-2">
            Searching USDA…
          </p>
        ) : results.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-4">
            No ingredients found
          </p>
        ) : (
          results.map((item) => {
            const isSelected = selectedIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                  isSelected
                    ? "bg-[var(--mint-soft)] border border-[var(--mint)]/30"
                    : "hover:bg-white/5 border border-transparent"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">USDA</p>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] shrink-0">
                  {item.calories} cal/100g · P{item.protein}
                </p>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
