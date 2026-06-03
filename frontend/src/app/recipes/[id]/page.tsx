"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import CommentList, { type Comment } from "@/components/CommentList";
import CommentInput from "@/components/CommentInput";
import LikeDislikeButtons from "@/components/LikeDislikeButtons";
import RecipeStatsBar from "@/components/RecipeStatsBar";
import { API_BASE, type AuthUser, getStoredUser, isAdmin } from "@/lib/api";
import {
  parseIngredientsPayload,
  getRecipeMacros,
  getIngredientScaledMacros,
  formatMacro,
} from "@/lib/recipeUtils";

type Recipe = {
  id: number;
  title: string;
  description: string;
  ingredients: unknown;
  steps: string[];
  cookTime: string | null;
  servingSize: number | null;
  category: string | null;
  tags: string[];
  imageUrl: string | null;
  createdAt: string;
  user: {
    id: number;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
};

export default function RecipeDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser] = useState<AuthUser | null>(() => getStoredUser());
  const [tipsBusy, setTipsBusy] = useState(false);
  const [tips, setTips] = useState<string[]>([]);
  const [swaps, setSwaps] = useState<Array<{ ingredient: string; alternative: string }>>([]);

  useEffect(() => {
    if (!currentUser) {
      router.push("/login");
      return;
    }

    Promise.all([
      fetch(`${API_BASE}/api/recipes/${id}`),
      fetch(`${API_BASE}/api/recipes/${id}/comments`),
    ])
      .then(async ([recipeRes, commentsRes]) => {
        if (!recipeRes.ok) throw new Error("Recipe not found");
        setRecipe(await recipeRes.json());
        if (commentsRes.ok) {
          const data = await commentsRes.json();
          setComments(data.comments ?? []);
        }
      })
      .catch((err) => setError(err.message || "Failed to load recipe"))
      .finally(() => {
        setLoading(false);
        if (window.location.hash === "#comments") {
          setTimeout(() => {
            document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }
      });
  }, [id, currentUser, router]);

  async function handleDelete() {
    if (!confirm("Delete this recipe?")) return;
    const token = localStorage.getItem("token");
    const url = isAdmin(currentUser) && recipe?.user.id !== currentUser?.id
      ? `${API_BASE}/api/admin/recipes/${id}`
      : `${API_BASE}/api/recipes/${id}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) router.push("/feed");
  }

  async function loadCookingTips() {
    if (!recipe) return;
    setTipsBusy(true);
    try {
      const { items } = parseIngredientsPayload(recipe.ingredients);
      const res = await fetch(`${API_BASE}/api/food/ai/cooking-tips`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: recipe.title,
          ingredients: items,
          steps: recipe.steps,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "AI tips failed.");
        return;
      }
      setTips(Array.isArray(data.tips) ? data.tips : []);
      setSwaps(Array.isArray(data.swaps) ? data.swaps : []);
    } catch {
      alert("Could not reach AI service.");
    } finally {
      setTipsBusy(false);
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-[var(--text-muted)]">Loading recipe…</p>
        </div>
      </AppShell>
    );
  }

  if (error || !recipe) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <p className="text-red-400">{error || "Recipe not found"}</p>
          <Link href="/feed" className="text-[var(--accent)] font-semibold hover:underline">
            ← Back to feed
          </Link>
        </div>
      </AppShell>
    );
  }

  const { items: ingredients } = parseIngredientsPayload(recipe.ingredients);
  const macros = getRecipeMacros(recipe.ingredients);
  const servings = recipe.servingSize && recipe.servingSize > 0 ? recipe.servingSize : 1;

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 py-6 lg:py-8">
        <Link
          href="/feed"
          className="text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition"
        >
          ← Back to feed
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
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold">{recipe.title}</h1>
                <Link
                  href={`/profile/${recipe.user.id}`}
                  className="inline-flex items-center gap-2 mt-3 group"
                >
                  {recipe.user.avatarUrl ? (
                    <img
                      src={recipe.user.avatarUrl}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)] text-sm font-bold">
                      {recipe.user.username[0]?.toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--accent)]">
                    {recipe.user.username}
                  </span>
                </Link>
              </div>
              <div className="flex items-center gap-2">
                {currentUser?.id === recipe.user.id && (
                  <Link
                    href={`/recipes/${recipe.id}/edit`}
                    className="btn-ghost text-sm px-3 py-1.5 cursor-pointer"
                  >
                    Edit
                  </Link>
                )}
                {(currentUser?.id === recipe.user.id || isAdmin(currentUser)) && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="btn-ghost text-red-400 border-red-500/30 text-sm px-3 py-1.5 cursor-pointer hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>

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

            {macros.calories > 0 && (
              <div
                className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-[var(--border)]"
                style={{ background: "var(--gradient-card)" }}
              >
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Calories / serving
                  </p>
                  <p className="text-lg font-bold text-[var(--mint)]">
                    {formatMacro(macros.calories / servings, "")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Protein
                  </p>
                  <p className="text-lg font-bold">{formatMacro(macros.protein / servings)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Carbs
                  </p>
                  <p className="text-lg font-bold">{formatMacro(macros.carbs / servings)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Fat
                  </p>
                  <p className="text-lg font-bold">{formatMacro(macros.fat / servings)}</p>
                </div>
              </div>
            )}

            <p className="mt-6 text-[var(--text-secondary)] leading-relaxed">
              {recipe.description}
            </p>

            <div className="mt-8">
              <h2 className="font-display text-xl font-semibold mb-2">Ingredients</h2>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Hover for macros per amount
              </p>
              <div className="space-y-2">
                {ingredients.map((raw, i) => {
                  const ing = getIngredientScaledMacros(raw);
                  const amount = ing.amount?.trim() || "100g";
                  return (
                    <div
                      key={i}
                      className="group relative flex items-center justify-between gap-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]"
                    >
                      <div>
                        <p className="font-medium">{ing.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{amount}</p>
                      </div>
                      {(ing.calories ?? 0) > 0 && (
                        <p className="text-xs text-[var(--mint)] shrink-0">
                          {Math.round(ing.calories ?? 0)} cal
                        </p>
                      )}
                      <div className="pointer-events-none absolute left-0 right-0 bottom-full mb-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="mx-2 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xl text-xs">
                          <p className="font-semibold mb-1">{ing.name}</p>
                          <p className="text-[var(--text-muted)] mb-2">For {amount}</p>
                          <p>
                            {formatMacro(ing.calories ?? 0, "")} cal · P{" "}
                            {formatMacro(ing.protein ?? 0)} · C {formatMacro(ing.carbs ?? 0)} ·
                            F {formatMacro(ing.fat ?? 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-xl font-semibold mb-4">Steps</h2>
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
            </div>

            <div className="mt-8 card-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-[var(--sky)]">AI cooking coach</h2>
                <button
                  type="button"
                  onClick={loadCookingTips}
                  disabled={tipsBusy}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--sky)]/40 text-[var(--sky)] hover:bg-[var(--sky-soft)] disabled:opacity-40 cursor-pointer"
                >
                  {tipsBusy ? "Thinking…" : "Get tips & swaps"}
                </button>
              </div>
              {(tips.length > 0 || swaps.length > 0) && (
                <div className="mt-3 space-y-3">
                  {tips.length > 0 && (
                    <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
                      {tips.map((tip, idx) => (
                        <li key={`${tip}-${idx}`}>• {tip}</li>
                      ))}
                    </ul>
                  )}
                  {swaps.length > 0 && (
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        Easy swaps
                      </p>
                      <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
                        {swaps.map((swap, idx) => (
                          <li key={`${swap.ingredient}-${idx}`}>
                            {swap.ingredient} → {swap.alternative}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-[var(--border)]">
              <LikeDislikeButtons
                recipeId={recipe.id}
                isLoggedIn={Boolean(currentUser)}
              />
            </div>
          </div>
        </article>

        <section
          id="comments"
          className="card-surface p-6 lg:p-8 mt-6"
        >
          <h2 className="font-display text-xl font-semibold mb-4">
            Comments ({comments.length})
          </h2>

          {currentUser ? (
            <div className="mb-6">
              <CommentInput
                recipeId={recipe.id}
                onCommentAdded={(c) => setComments((prev) => [c, ...prev])}
              />
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] mb-6">
              <Link href="/login" className="text-[var(--accent)] hover:underline">
                Log in
              </Link>{" "}
              to comment
            </p>
          )}

          <CommentList
            comments={comments}
            currentUser={currentUser}
            onDeleted={(cid) =>
              setComments((prev) => prev.filter((c) => c.id !== cid))
            }
          />
        </section>
      </div>
    </AppShell>
  );
}
