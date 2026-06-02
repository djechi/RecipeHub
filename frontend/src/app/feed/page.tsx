"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import FeedPost, { type FeedRecipe } from "@/components/FeedPost";
import SearchInput from "@/components/SearchInput";
import { API_BASE, getStoredUser } from "@/lib/api";

export default function FeedPage() {
  const router = useRouter();
  const [user] = useState(() => getStoredUser());
  const [recipes, setRecipes] = useState<FeedRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [recipeSearch, setRecipeSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const loadRecipes = useCallback(async (pageNum: number, append = false) => {
    const res = await fetch(
      `${API_BASE}/api/recipes?page=${pageNum}&limit=10`,
    );
    const data = await res.json();
    const batch: FeedRecipe[] = (data.recipes ?? []).map(
      (r: FeedRecipe & { _count?: { comments: number; recipeLikes: number } }) => ({
        ...r,
        commentCount: r._count?.comments ?? r.commentCount ?? 0,
        likeCount: r.likeCount ?? r._count?.recipeLikes ?? 0,
      }),
    );
    setRecipes((prev) => (append ? [...prev, ...batch] : batch));
    const totalPages = data.pagination?.totalPages ?? 1;
    setHasMore(pageNum < totalPages);
  }, []);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    loadRecipes(1).finally(() => setLoading(false));
  }, [user, router, loadRecipes]);

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        (r as FeedRecipe & { tags?: string[] }).tags?.some((t) =>
          t.toLowerCase().includes(q),
        ),
    );
  }, [recipes, recipeSearch]);

  function loadMore() {
    const next = page + 1;
    setPage(next);
    loadRecipes(next, true);
  }

  if (!user) return null;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-6 lg:py-8">
        <header className="mb-6">
          <h1 className="font-display text-3xl font-bold">Feed</h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">
            Discover recipes from the community
          </p>
        </header>

        <div className="mb-6">
          <SearchInput
            value={recipeSearch}
            onChange={setRecipeSearch}
            placeholder="Search recipes…"
          />
        </div>

        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="card-surface h-80 animate-pulse opacity-50"
              />
            ))}
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-4xl mb-4">🥘</p>
            <p className="text-[var(--text-secondary)]">
              {recipeSearch ? "No recipes match your search." : "No recipes yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredRecipes.map((recipe, i) => (
              <FeedPost key={recipe.id} recipe={recipe} index={i} />
            ))}
            {hasMore && !recipeSearch && (
              <button
                type="button"
                onClick={loadMore}
                className="w-full btn-ghost py-3 text-sm cursor-pointer"
              >
                Load more
              </button>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
