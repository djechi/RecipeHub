"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import IngredientPicker, { type PantrySelection } from "@/components/IngredientPicker";
import RecipeStatsBar from "@/components/RecipeStatsBar";
import { API_BASE } from "@/lib/api";
import {
  matchScore,
  recipeMatchesPantry,
  normalizeIngredients,
  getRecipeMacros,
  formatPrice,
  buildIngredientSearchParams,
} from "@/lib/recipeUtils";

type RecipeRow = {
  id: number;
  title: string;
  description: string;
  ingredients: unknown;
  servingSize: number | null;
  cookTime: string | null;
  imageUrl: string | null;
  user: { username: string };
};

type SpoonRecipe = {
  id: number;
  title: string;
  imageUrl: string | null;
  usedIngredientCount: number;
  missedIngredientCount: number;
  likes: number;
  source: "spoonacular";
};

export default function RecipeFindPanel() {
  const [pantry, setPantry] = useState<PantrySelection[]>([]);
  const [recipes, setRecipes] = useState<RecipeRow[]>([]);
  const [spoonRecipes, setSpoonRecipes] = useState<SpoonRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [spoonLoading, setSpoonLoading] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiIdeas, setAiIdeas] = useState<Array<{ title: string; blurb: string }>>([]);

  const pantryNames = pantry.map((p) => p.name);
  const pantryCost = pantry.reduce(
    (s, p) => s + Number((p as { defaultPrice?: number }).defaultPrice ?? 0),
    0,
  );

  useEffect(() => {
    if (pantryNames.length === 0) {
      setRecipes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/recipes/match?${buildIngredientSearchParams(pantryNames)}`,
        );
        const data = await res.json();
        setRecipes(data.recipes ?? []);
      } catch {
        setRecipes([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [pantryNames.join(",")]);

  useEffect(() => {
    if (pantryNames.length === 0) {
      setSpoonRecipes([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSpoonLoading(true);
      try {
        const res = await fetch(
          `${API_BASE}/api/food/recipes/by-ingredients?${buildIngredientSearchParams(pantryNames)}`,
        );
        const data = await res.json();
        setSpoonRecipes(data.recipes ?? []);
      } catch {
        setSpoonRecipes([]);
      } finally {
        setSpoonLoading(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [pantryNames.join(",")]);

  const results = useMemo(() => {
    return recipes
      .map((recipe) => {
        const ings = normalizeIngredients(recipe.ingredients);
        const canMake = recipeMatchesPantry(ings, pantryNames);
        const score = matchScore(ings, pantryNames);
        const macros = getRecipeMacros(recipe.ingredients);
        return { recipe, canMake, score, macros };
      })
      .filter((r) => pantryNames.length === 0 || r.score > 0)
      .sort((a, b) => {
        if (a.canMake !== b.canMake) return a.canMake ? -1 : 1;
        return b.score - a.score;
      });
  }, [recipes, pantryNames]);

  const canMakeCount = results.filter((r) => r.canMake).length;

  async function getAiIdeas() {
    if (pantryNames.length < 2) {
      alert("Add at least 2 ingredients first.");
      return;
    }
    setAiBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/food/ai/meal-ideas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients: pantryNames }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "AI ideas failed.");
        return;
      }
      setAiIdeas(Array.isArray(data.ideas) ? data.ideas : []);
    } catch {
      alert("Could not reach AI service.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6">
      <IngredientPicker selected={pantry} onChange={setPantry} compact />

      <div>
        {pantry.length > 0 && (
          <div className="card-surface p-4 mb-4 space-y-3">
            <div className="flex flex-wrap gap-3 items-center">
            <div>
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wide">
                Pantry
              </p>
              <p className="text-2xl font-bold text-[var(--gold)]">
                {pantryCost > 0 ? formatPrice(pantryCost) : `${pantry.length} items`}
              </p>
            </div>
            <div className="h-8 w-px bg-[var(--border)] hidden sm:block" />
            <div>
              <p className="text-xs text-[var(--text-muted)]">You can make</p>
              <p className="text-2xl font-bold text-[var(--mint)]">{canMakeCount}</p>
            </div>
            <div className="h-8 w-px bg-[var(--border)] hidden sm:block" />
            <div>
              <p className="text-xs text-[var(--text-muted)]">Spoonacular ideas</p>
              <p className="text-2xl font-bold text-[var(--accent)]">
                {spoonLoading ? "…" : spoonRecipes.length}
              </p>
            </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={getAiIdeas}
                disabled={aiBusy}
                className="px-3 py-1.5 text-xs rounded-lg border border-[var(--sky)]/40 text-[var(--sky)] hover:bg-[var(--sky-soft)] disabled:opacity-40 cursor-pointer"
              >
                {aiBusy ? "Thinking…" : "AI: what should I cook?"}
              </button>
              {aiIdeas.length > 0 && (
                <span className="text-xs text-[var(--sky)]">{aiIdeas.length} idea(s)</span>
              )}
            </div>
            {aiIdeas.length > 0 && (
              <ul className="space-y-1.5 text-sm">
                {aiIdeas.map((idea, idx) => (
                  <li key={`${idea.title}-${idx}`} className="text-[var(--text-secondary)]">
                    <span className="text-[var(--sky)] font-semibold">{idea.title}:</span>{" "}
                    {idea.blurb}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {pantry.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-5xl mb-4">🧺</p>
            <p className="text-[var(--text-secondary)]">
              Search and click ingredients on the left — we&apos;ll find recipes you can make
            </p>
          </div>
        ) : (
          <>
            <h2 className="font-semibold text-lg mb-3">Community recipes</h2>
            {loading ? (
              <p className="text-[var(--text-muted)] text-center py-8">Loading…</p>
            ) : results.length === 0 ? (
              <div className="card-surface p-6 text-center text-[var(--text-secondary)] mb-8">
                No community matches yet — try Spoonacular below or post your own recipe!
              </div>
            ) : (
              <div className="space-y-3 mb-8">
                {results.map(({ recipe, canMake, score, macros }) => (
                  <Link
                    key={recipe.id}
                    href={`/recipes/${recipe.id}`}
                    className="card-surface p-4 flex gap-4 hover:border-[var(--accent)]/40 transition block"
                  >
                    <div className="w-20 h-20 rounded-xl bg-[var(--bg-elevated)] shrink-0 overflow-hidden">
                      {recipe.imageUrl ? (
                        <img
                          src={recipe.imageUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl opacity-40">
                          🍽
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold truncate">{recipe.title}</h3>
                        <span
                          className={`stat-pill shrink-0 ${
                            canMake ? "stat-pill-macro" : "stat-pill-serving"
                          }`}
                        >
                          {canMake ? "✓ Ready" : `${score}%`}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        by {recipe.user.username}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {macros.totalPrice > 0 && (
                          <span className="stat-pill stat-pill-price text-[10px]">
                            {formatPrice(macros.totalPrice)}
                          </span>
                        )}
                        {macros.calories > 0 && (
                          <span className="stat-pill stat-pill-macro text-[10px]">
                            {Math.round(macros.calories)} cal
                          </span>
                        )}
                      </div>
                      <RecipeStatsBar
                        ingredients={recipe.ingredients}
                        servingSize={recipe.servingSize}
                        cookTime={recipe.cookTime}
                        compact
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <h2 className="font-semibold text-lg mb-3">Spoonacular recipes</h2>
            {spoonLoading ? (
              <p className="text-[var(--text-muted)] text-center py-8">
                Searching Spoonacular…
              </p>
            ) : spoonRecipes.length === 0 ? (
              <div className="card-surface p-6 text-center text-[var(--text-secondary)]">
                No Spoonacular matches for this pantry.
              </div>
            ) : (
              <div className="space-y-3">
                {spoonRecipes.map((recipe) => (
                  <Link
                    key={recipe.id}
                    href={`/recipes/spoonacular/${recipe.id}`}
                    className="card-surface p-4 flex gap-4 hover:border-[var(--gold)]/40 transition block"
                  >
                    <div className="w-20 h-20 rounded-xl bg-[var(--bg-elevated)] shrink-0 overflow-hidden">
                      {recipe.imageUrl ? (
                        <img
                          src={recipe.imageUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl opacity-40">
                          🍽
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold truncate">{recipe.title}</h3>
                        <span className="stat-pill stat-pill-serving shrink-0">
                          Spoonacular
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        Uses {recipe.usedIngredientCount} of your ingredients ·{" "}
                        {recipe.missedIngredientCount} missing
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
