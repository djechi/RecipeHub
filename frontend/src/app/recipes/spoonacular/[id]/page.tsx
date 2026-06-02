"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import RecipeStatsBar from "@/components/RecipeStatsBar";
import { API_BASE, authHeaders, getStoredUser } from "@/lib/api";
import { formatPrice, formatMacro } from "@/lib/recipeUtils";

type SpoonRecipe = {
  id: number;
  source: "spoonacular";
  title: string;
  description: string;
  imageUrl: string | null;
  ingredients: { name: string; amount?: string }[];
  steps: string[];
  cookTime: string | null;
  servingSize: number | null;
  category: string | null;
  tags: string[];
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    totalPrice: number;
    pricePerServing: number;
  };
  sourceUrl: string | null;
  healthScore: number | null;
  likes: number;
};

export default function SpoonacularRecipePage() {
  const { id } = useParams();
  const router = useRouter();
  const [recipe, setRecipe] = useState<SpoonRecipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedRecipeId, setSavedRecipeId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [currentUser] = useState(() => getStoredUser());

  useEffect(() => {
    if (!currentUser) {
      router.push("/login");
      return;
    }

    fetch(`${API_BASE}/api/food/recipes/spoonacular/${id}`, {
      headers: authHeaders(),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Recipe not found");
        }
        const data = await res.json();
        setRecipe(data.recipe);
        setSavedRecipeId(data.savedRecipeId ?? null);
      })
      .catch((err) => setError(err.message || "Failed to load recipe"))
      .finally(() => setLoading(false));
  }, [id, currentUser, router]);

  async function saveToRecipeHub() {
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch(
        `${API_BASE}/api/food/recipes/spoonacular/${id}/save`,
        { method: "POST", headers: authHeaders() },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save recipe");

      setSavedRecipeId(data.recipe.id);
      setSaveMessage(
        data.alreadySaved
          ? "Already on your RecipeHub profile — opening it now…"
          : "Saved! Opening your community recipe…",
      );
      setTimeout(() => router.push(`/recipes/${data.recipe.id}`), 1200);
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-[var(--text-muted)]">Loading recipe from Spoonacular…</p>
        </div>
      </AppShell>
    );
  }

  if (error || !recipe) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <p className="text-red-400">{error || "Recipe not found"}</p>
          <Link href="/feed?tab=find" className="text-[var(--accent)] font-semibold hover:underline">
            ← Back to builder
          </Link>
        </div>
      </AppShell>
    );
  }

  const servings = recipe.servingSize && recipe.servingSize > 0 ? recipe.servingSize : 1;
  const n = recipe.nutrition;

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 py-6 lg:py-8">
        <Link
          href="/build"
          className="text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition"
        >
          ← Back to ingredient finder
        </Link>

        <article className="card-surface overflow-hidden mt-4">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full aspect-[16/9] object-cover"
            />
          ) : (
            <div className="w-full aspect-[16/9] bg-[var(--bg-elevated)] flex items-center justify-center text-6xl opacity-30">
              🍽️
            </div>
          )}

          <div className="p-6 lg:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="font-display text-3xl font-bold">{recipe.title}</h1>
              <span className="stat-pill stat-pill-serving">Spoonacular</span>
            </div>

            <p className="text-sm text-[var(--text-muted)] mt-2">
              {recipe.likes} likes on Spoonacular
              {recipe.healthScore != null && ` · Health score ${recipe.healthScore}`}
            </p>

            <div className="flex flex-wrap gap-2 mt-4">
              {recipe.category && (
                <span className="stat-pill stat-pill-serving">{recipe.category}</span>
              )}
              {recipe.tags.map((tag) => (
                <span
                  key={tag}
                  className="stat-pill bg-white/5 text-[var(--text-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <RecipeStatsBar
              ingredients={recipe.ingredients}
              servingSize={recipe.servingSize}
              cookTime={recipe.cookTime}
            />

            {(n.calories > 0 || n.totalPrice > 0) && (
              <div
                className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-xl border border-[var(--border)]"
                style={{ background: "var(--gradient-card)" }}
              >
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Est. cost
                  </p>
                  <p className="text-lg font-bold text-[var(--gold)]">
                    {formatPrice(n.totalPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Per serving
                  </p>
                  <p className="text-lg font-bold text-[var(--gold)]">
                    {formatPrice(n.pricePerServing)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Calories
                  </p>
                  <p className="text-lg font-bold text-[var(--mint)]">
                    {formatMacro(n.calories / servings, "")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Protein
                  </p>
                  <p className="text-lg font-bold">{formatMacro(n.protein / servings)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Carbs / Fat
                  </p>
                  <p className="text-sm font-semibold mt-1">
                    {formatMacro(n.carbs / servings)} / {formatMacro(n.fat / servings)}
                  </p>
                </div>
              </div>
            )}

            {recipe.description && (
              <p className="mt-6 text-[var(--text-secondary)] leading-relaxed">
                {recipe.description}
              </p>
            )}

            <div className="mt-8">
              <h2 className="font-display text-xl font-semibold mb-4">Ingredients</h2>
              <div className="space-y-2">
                {recipe.ingredients.map((ing, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]"
                  >
                    <div>
                      <p className="font-medium capitalize">{ing.name}</p>
                      {ing.amount && (
                        <p className="text-xs text-[var(--text-muted)]">{ing.amount}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-xl font-semibold mb-4">Steps</h2>
              {recipe.steps.length === 0 ? (
                <p className="text-[var(--text-muted)] text-sm">
                  No step-by-step instructions available for this recipe.
                </p>
              ) : (
                <ol className="space-y-4">
                  {recipe.steps.map((step, i) => (
                    <li key={i} className="flex gap-4">
                      <span className="w-8 h-8 rounded-full bg-[var(--accent)] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <p className="text-[var(--text-secondary)] pt-1 leading-relaxed">
                        {step}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-[var(--border)] space-y-4">
              <div className="flex flex-wrap gap-3">
                {savedRecipeId ? (
                  <Link
                    href={`/recipes/${savedRecipeId}`}
                    className="btn-primary px-5 py-2.5 text-sm"
                  >
                    View on RecipeHub →
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={saveToRecipeHub}
                    disabled={saving}
                    className="btn-primary px-5 py-2.5 text-sm cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Saving…" : "Save to RecipeHub"}
                  </button>
                )}
                {recipe.sourceUrl && (
                  <a
                    href={recipe.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost px-4 py-2.5 text-sm"
                  >
                    Original source ↗
                  </a>
                )}
              </div>
              {saveMessage && (
                <p
                  className={`text-sm ${saveMessage.includes("Failed") ? "text-red-400" : "text-[var(--mint)]"}`}
                >
                  {saveMessage}
                </p>
              )}
              <p className="text-xs text-[var(--text-muted)]">
                Saving posts this recipe to your profile so you and others can like,
                comment, and save it on RecipeHub.
              </p>
            </div>
          </div>
        </article>
      </div>
    </AppShell>
  );
}
