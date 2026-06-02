"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { UsdaFood } from "@/lib/usdaIngredient";
import { API_BASE } from "@/lib/api";
import { HiMagnifyingGlass } from "react-icons/hi2";

type IngredientSearchInputProps = {
  value: string;
  onChange: (name: string) => void;
  onSelect: (item: UsdaFood) => void;
  placeholder?: string;
};

export default function IngredientSearchInput({
  value,
  onChange,
  onSelect,
  placeholder = "Search USDA ingredients…",
}: IngredientSearchInputProps) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<UsdaFood[]>([]);
  const [searching, setSearching] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const q = value.trim();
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
          (data.ingredients ?? []).map(
            (i: UsdaFood & { source?: string }) =>
              ({
                ...i,
                source: "usda" as const,
              }) as UsdaFood,
          ),
        );
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [value]);

  const showDropdown = open && value.trim().length >= 2;

  function pick(item: UsdaFood) {
    onSelect(item);
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="search-bar">
        <HiMagnifyingGlass className="search-bar-icon" aria-hidden />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="search-bar-input"
          autoComplete="off"
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
        />
      </div>

      {showDropdown && (
        <ul
          className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xl scrollbar-thin"
          role="listbox"
        >
          {searching && (
            <li className="px-3 py-2 text-xs text-[var(--text-muted)]">
              Searching USDA…
            </li>
          )}
          {!searching && results.length === 0 && (
            <li className="px-3 py-2 text-xs text-[var(--text-muted)]">
              No USDA foods found — try another search
            </li>
          )}
          {results.map((item) => (
            <li key={item.id} role="option">
              <button
                type="button"
                onClick={() => pick(item)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-white/5 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {item.category || "USDA"}
                  </p>
                </div>
                {item.calories > 0 && (
                  <p className="text-[10px] text-[var(--text-muted)] shrink-0">
                    {item.calories} cal/100g
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
