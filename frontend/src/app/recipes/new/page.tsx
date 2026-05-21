"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"] as const;

const COMMON_TAGS = [
  "High-Protein", "Vegetarian", "Vegan", "Gluten-Free",
  "Quick", "Healthy", "Comfort Food", "Low-Carb",
];

export default function CreateRecipePage() {
  const router = useRouter();

  // Auth guard — redirect if no JWT in localStorage
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/login");
    }
  }, [router]);

  // ── Form state ──────────────────────────────────────────────────────────────
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState<string[]>([""]);
  const [steps, setSteps] = useState<string[]>([""]);
  const [cookTime, setCookTime] = useState("");
  const [servingSize, setServingSize] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [tags, setTags] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // ── Dynamic list helpers ────────────────────────────────────────────────────
  function updateListItem(
    list: string[],
    setList: (v: string[]) => void,
    index: number,
    value: string
  ) {
    const next = [...list];
    next[index] = value;
    setList(next);
  }

  function addListItem(list: string[], setList: (v: string[]) => void) {
    setList([...list, ""]);
  }

  function removeListItem(
    list: string[],
    setList: (v: string[]) => void,
    index: number
  ) {
    if (list.length === 1) return; // keep at least one field
    setList(list.filter((_, i) => i !== index));
  }

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const filledIngredients = ingredients.filter((i) => i.trim());
    const filledSteps = steps.filter((s) => s.trim());

    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }
    if (filledIngredients.length === 0) {
      setError("Add at least one ingredient.");
      return;
    }
    if (filledSteps.length === 0) {
      setError("Add at least one step.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("http://localhost:8080/api/recipes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          ingredients: filledIngredients,
          steps: filledSteps,
          cook_time: cookTime ? parseInt(cookTime) : undefined,
          serving_size: servingSize ? parseInt(servingSize) : undefined,
          category,
          tags,
          image_url: imageUrl.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create recipe");
      }

      const recipe = await res.json();
      setSuccess(true);
      setTimeout(() => router.push(`/recipes/${recipe.id}`), 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  // ── UI ──────────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-md p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Create a Recipe</h1>

        {success && (
          <div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4 text-green-700 font-medium">
            Recipe created! Redirecting…
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4 text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Spicy Chicken Tacos"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="A short description of your recipe…"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
            />
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Ingredients <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {ingredients.map((ing, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <span className="text-gray-400 text-sm w-5 text-right shrink-0">
                    {i + 1}.
                  </span>
                  <input
                    type="text"
                    value={ing}
                    onChange={(e) =>
                      updateListItem(ingredients, setIngredients, i, e.target.value)
                    }
                    placeholder="e.g. 2 cups flour"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem(ingredients, setIngredients, i)}
                    className="text-gray-400 hover:text-red-500 transition-colors text-lg leading-none"
                    aria-label="Remove ingredient"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addListItem(ingredients, setIngredients)}
              className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-medium"
            >
              + Add ingredient
            </button>
          </div>

          {/* Steps */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Steps <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {steps.map((step, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <span className="text-gray-400 text-sm w-5 text-right shrink-0 mt-2">
                    {i + 1}.
                  </span>
                  <textarea
                    value={step}
                    onChange={(e) =>
                      updateListItem(steps, setSteps, i, e.target.value)
                    }
                    rows={2}
                    placeholder={`Step ${i + 1}…`}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem(steps, setSteps, i)}
                    className="text-gray-400 hover:text-red-500 transition-colors text-lg leading-none mt-2"
                    aria-label="Remove step"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addListItem(steps, setSteps)}
              className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-medium"
            >
              + Add step
            </button>
          </div>

          {/* Cook time + Serving size */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Cook Time (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="e.g. 30"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Serving Size
              </label>
              <input
                type="number"
                min={1}
                value={servingSize}
                onChange={(e) => setServingSize(e.target.value)}
                placeholder="e.g. 4"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tags
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                    tags.includes(tag)
                      ? "bg-orange-500 text-white border-orange-500"
                      : "bg-white text-gray-600 border-gray-300 hover:border-orange-400"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Image URL */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Image URL <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://…"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || success}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 rounded-xl transition-colors text-base"
          >
            {submitting ? "Posting…" : "Post Recipe"}
          </button>
        </form>
      </div>
    </main>
  );
}
