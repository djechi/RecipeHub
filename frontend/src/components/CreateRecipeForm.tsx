"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUpload from "@/components/ImageUpload";
import IngredientSearchInput from "@/components/IngredientSearchInput";
import RecipeMacroSummary from "@/components/RecipeMacroSummary";
import { API_BASE, authHeaders } from "@/lib/api";
import type { UsdaFood } from "@/lib/usdaIngredient";
import type { IngredientItem } from "@/lib/recipeUtils";
import { applyAmountToIngredient, buildIngredientsPayload } from "@/lib/recipeUtils";
import { HiPlus, HiTrash } from "react-icons/hi2";

const CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"] as const;

const COMMON_TAGS = [
  "High-Protein",
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Quick",
  "Healthy",
  "Comfort Food",
  "Low-Carb",
];

const emptyIngredient = (): IngredientItem => ({
  name: "",
  amount: "100g",
});

type InitialData = {
  title: string;
  description: string;
  ingredients: IngredientItem[];
  steps: string[];
  cookTime: string;
  servingSize: string;
  category: string;
  tags: string[];
  imageUrl: string;
};

type CreateRecipeFormProps = {
  onPosted?: (recipeId: number) => void;
  onCancel?: () => void;
  recipeId?: number;
  initialData?: InitialData;
};

export default function CreateRecipeForm({
  onPosted,
  onCancel,
  recipeId,
  initialData,
}: CreateRecipeFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [ingredients, setIngredients] = useState<IngredientItem[]>(
    initialData?.ingredients?.length ? initialData.ingredients : [emptyIngredient()],
  );
  const [steps, setSteps] = useState<string[]>(
    initialData?.steps?.length ? initialData.steps : [""],
  );
  const [cookTime, setCookTime] = useState(initialData?.cookTime ?? "");
  const [servingSize, setServingSize] = useState(initialData?.servingSize ?? "");
  const [category, setCategory] = useState<string>(initialData?.category ?? CATEGORIES[0]);
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [imageUrl, setImageUrl] = useState(initialData?.imageUrl ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loadingNutrition, setLoadingNutrition] = useState<number | null>(null);
  const [aiCopyBusy, setAiCopyBusy] = useState(false);
  const [aiCopyNote, setAiCopyNote] = useState("");

  const servings = servingSize ? Math.max(1, parseInt(servingSize, 10) || 1) : 1;

  function updateIngredient(i: number, field: "name" | "amount", val: string) {
    setIngredients((prev) => {
      const next = [...prev];
      const item = { ...next[i], [field]: val };
      if (field === "amount" && item.caloriesPer100g != null) {
        next[i] = applyAmountToIngredient(item);
      } else {
        next[i] = item;
      }
      return next;
    });
  }

  async function selectUsdaIngredient(i: number, food: UsdaFood) {
    setLoadingNutrition(i);
    try {
      const res = await fetch(
        `${API_BASE}/api/food/ingredients/${food.fdcId}/nutrition`,
      );
      const data = await res.json();
      const ing = data.ingredient;
      if (!ing) return;

      const base: IngredientItem = {
        name: ing.name ?? food.name,
        fdcId: food.fdcId,
        amount: "100g",
        caloriesPer100g: ing.calories ?? food.calories,
        proteinPer100g: ing.protein ?? food.protein,
        carbsPer100g: ing.carbs ?? food.carbs,
        fatPer100g: ing.fat ?? food.fat,
        per100g: true,
      };

      setIngredients((prev) => {
        const next = [...prev];
        next[i] = applyAmountToIngredient(base);
        return next;
      });
    } catch {
      const base: IngredientItem = {
        name: food.name,
        fdcId: food.fdcId,
        amount: "100g",
        caloriesPer100g: food.calories,
        proteinPer100g: food.protein,
        carbsPer100g: food.carbs,
        fatPer100g: food.fat,
        per100g: true,
      };
      setIngredients((prev) => {
        const next = [...prev];
        next[i] = applyAmountToIngredient(base);
        return next;
      });
    } finally {
      setLoadingNutrition(null);
    }
  }

  function onAmountBlur(i: number) {
    setIngredients((prev) => {
      const next = [...prev];
      if (next[i]?.caloriesPer100g != null) {
        next[i] = applyAmountToIngredient(next[i]);
      }
      return next;
    });
  }

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  async function draftWithAi() {
    const filled = ingredients.filter((i) => i.name.trim());
    if (!title.trim() && filled.length === 0) {
      alert("Add a title or at least one ingredient first.");
      return;
    }

    setAiCopyBusy(true);
    setAiCopyNote("");
    try {
      const res = await fetch(`${API_BASE}/api/food/ai/suggest-copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          ingredients: filled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "AI draft failed.");
        return;
      }

      const suggestion = data.suggestion;
      if (!suggestion) return;

      if (suggestion.description && !description.trim()) {
        setDescription(suggestion.description);
      }

      if (Array.isArray(suggestion.suggestedTags) && suggestion.suggestedTags.length) {
        setTags((prev) => Array.from(new Set([...prev, ...suggestion.suggestedTags])));
      }

      setAiCopyNote("Drafted description and suggested tags.");
    } catch {
      alert("Could not reach AI service.");
    } finally {
      setAiCopyBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const filledIngredients = buildIngredientsPayload(
      ingredients.filter((i) => i.name.trim()),
    );

    const filledSteps = steps.filter((s) => s.trim());

    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (
      (Array.isArray(filledIngredients)
        ? filledIngredients.length
        : filledIngredients.items.length) === 0
    ) {
      setError("Add at least one USDA ingredient.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (filledSteps.length === 0) {
      setError("Add at least one step.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    try {
      const url = recipeId ? `${API_BASE}/api/recipes/${recipeId}` : `${API_BASE}/api/recipes`;
      const method = recipeId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          ingredients: filledIngredients,
          steps: filledSteps,
          cook_time: cookTime || undefined,
          serving_size: servingSize ? parseInt(servingSize, 10) : undefined,
          category,
          tags,
          image_url: imageUrl.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (recipeId ? "Failed to update recipe" : "Failed to create recipe"));

      setSuccess(true);
      if (onPosted) {
        setTimeout(() => onPosted(data.id), 800);
      } else {
        setTimeout(() => router.push(`/recipes/${data.id}`), 1200);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  const hasUsdaIngredients = ingredients.some((i) => i.name.trim() && i.fdcId);

  return (
    <div className="max-w-3xl mx-auto">
      {success && (
        <div className="mb-6 rounded-xl border border-[var(--nutrition)]/40 bg-[var(--nutrition-soft)] p-4 text-[var(--nutrition)] text-center font-medium">
          {recipeId ? "Recipe updated! Redirecting…" : "Recipe posted! Redirecting…"}
        </div>
      )}

      {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card-surface p-6 space-y-4">
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Title <span className="text-[var(--accent)]">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Spicy Chicken Tacos"
            className="input-field"
          />

          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Description <span className="text-[var(--accent)]">*</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Tell the community about your dish…"
            className="input-field resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={draftWithAi}
              disabled={aiCopyBusy}
              className="px-3 py-1.5 text-xs rounded-lg border border-[var(--sky)]/40 text-[var(--sky)] hover:bg-[var(--sky-soft)] disabled:opacity-40 cursor-pointer"
            >
              {aiCopyBusy ? "Drafting…" : "AI: help write this"}
            </button>
            {aiCopyNote && (
              <p className="text-xs text-[var(--sky)]">{aiCopyNote}</p>
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="font-semibold mb-1">Ingredients <span className="text-[var(--accent)]">*</span></h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Search USDA, pick a food, then set how much you use (e.g. 200g, 2 cups).
            Nutrition is calculated automatically.
          </p>
          <div className="space-y-4">
            {ingredients.map((ing, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="text-xs font-medium text-[var(--text-muted)]">
                    Ingredient {i + 1}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setIngredients((prev) =>
                        prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
                      )
                    }
                    className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                    aria-label="Remove ingredient"
                  >
                    <HiTrash className="w-4 h-4" />
                  </button>
                </div>

                <IngredientSearchInput
                  value={ing.name}
                  onChange={(name) => updateIngredient(i, "name", name)}
                  onSelect={(food) => selectUsdaIngredient(i, food)}
                />

                {loadingNutrition === i && (
                  <p className="text-xs text-[var(--nutrition)]">Loading USDA nutrition…</p>
                )}

                {ing.fdcId && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      How much are you using?
                    </label>
                    <input
                      type="text"
                      value={ing.amount ?? ""}
                      onChange={(e) => updateIngredient(i, "amount", e.target.value)}
                      onBlur={() => onAmountBlur(i)}
                      placeholder="e.g. 200g, 1 cup, 8 oz"
                      className="input-field text-sm"
                    />
                    {(ing.calories ?? 0) > 0 && (
                      <p className="text-xs text-[var(--nutrition)] mt-1">
                        ≈ {Math.round(ing.calories ?? 0)} cal · P{ing.protein}g C
                        {ing.carbs}g F{ing.fat}g
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIngredients((p) => [...p, emptyIngredient()])}
            className="mt-3 flex items-center gap-1 text-sm text-[var(--accent)] font-semibold hover:underline cursor-pointer"
          >
            <HiPlus className="w-4 h-4" /> Add ingredient
          </button>
        </div>

        <div className="card-surface p-6">
          <h2 className="font-semibold mb-4">Steps <span className="text-[var(--accent)]">*</span></h2>
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-[var(--text-muted)] text-sm w-6 pt-2 shrink-0">
                  {i + 1}.
                </span>
                <textarea
                  value={step}
                  onChange={(e) => {
                    const next = [...steps];
                    next[i] = e.target.value;
                    setSteps(next);
                  }}
                  rows={2}
                  placeholder={`Step ${i + 1}`}
                  className="input-field flex-1 resize-none text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSteps((p) =>
                      p.length > 1 ? p.filter((_, idx) => idx !== i) : [""],
                    )
                  }
                  className="text-[var(--text-muted)] hover:text-red-400 cursor-pointer p-2"
                >
                  <HiTrash className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSteps((p) => [...p, ""])}
            className="mt-3 flex items-center gap-1 text-sm text-[var(--accent)] font-semibold cursor-pointer"
          >
            <HiPlus className="w-4 h-4" /> Add step
          </button>
        </div>

        <div className="card-surface p-6 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-[var(--text-secondary)]">Cook time (min)</label>
            <input
              type="number"
              min={1}
              value={cookTime}
              onChange={(e) => setCookTime(e.target.value)}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="text-sm text-[var(--text-secondary)]">Servings</label>
            <input
              type="number"
              min={1}
              value={servingSize}
              onChange={(e) => setServingSize(e.target.value)}
              className="input-field mt-1"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm text-[var(--text-secondary)]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field mt-1"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-surface p-6">
          <label className="text-sm text-[var(--text-secondary)] mb-2 block">Tags</label>
          <div className="flex flex-wrap gap-2">
            {COMMON_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  tags.includes(tag)
                    ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                    : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="card-surface p-6">
          <label className="text-sm text-[var(--text-secondary)] mb-3 block">
            Recipe photo (optional)
          </label>
          <ImageUpload value={imageUrl} onChange={setImageUrl} />
        </div>

        {hasUsdaIngredients && (
          <RecipeMacroSummary ingredients={ingredients} servingSize={servings} />
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting || success}
            className="flex-1 btn-primary py-3 cursor-pointer"
          >
            {submitting ? (recipeId ? "Saving…" : "Posting…") : (recipeId ? "Save changes" : "Post to feed")}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 btn-ghost py-3 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
