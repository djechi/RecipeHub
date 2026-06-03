"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import CreateRecipeForm from "@/components/CreateRecipeForm";
import { API_BASE, getStoredUser, getStoredToken } from "@/lib/api";
import { parseIngredientsPayload } from "@/lib/recipeUtils";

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
  user: { id: number };
};

const CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"];

export default function EditRecipePage() {
  const { id } = useParams();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getStoredToken()) { router.replace("/login"); return; }
    const currentUser = getStoredUser();
    fetch(`${API_BASE}/api/recipes/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Recipe not found");
        return res.json();
      })
      .then((data: Recipe) => {
        if (data.user.id !== currentUser?.id) {
          router.replace(`/recipes/${id}`);
          return;
        }
        setRecipe(data);
      })
      .catch((err) => setError(err.message || "Failed to load recipe"))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-[var(--text-muted)]">Loading…</p>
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

  const { items: parsedIngredients } = parseIngredientsPayload(recipe.ingredients);

  return (
    <AppShell>
      <div className="px-4 py-6 lg:py-8">
        <header className="max-w-3xl mx-auto mb-6">
          <Link
            href={`/recipes/${id}`}
            className="text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition"
          >
            ← Back to recipe
          </Link>
          <h1 className="font-display text-3xl font-bold mt-3">Edit recipe</h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">
            Update your recipe details below
          </p>
        </header>
        <CreateRecipeForm
          recipeId={recipe.id}
          initialData={{
            title: recipe.title,
            description: recipe.description,
            ingredients: parsedIngredients.length > 0 ? parsedIngredients : [{ name: "", amount: "100g" }],
            steps: recipe.steps.length > 0 ? recipe.steps : [""],
            cookTime: recipe.cookTime ?? "",
            servingSize: recipe.servingSize ? String(recipe.servingSize) : "",
            category: CATEGORIES.includes(recipe.category ?? "") ? (recipe.category ?? CATEGORIES[0]) : CATEGORIES[0],
            tags: recipe.tags ?? [],
            imageUrl: recipe.imageUrl ?? "",
          }}
          onPosted={(recipeId) => router.push(`/recipes/${recipeId}`)}
          onCancel={() => router.push(`/recipes/${id}`)}
        />
      </div>
    </AppShell>
  );
}