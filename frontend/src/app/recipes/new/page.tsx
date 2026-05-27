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

  // Auth guard
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.replace("/login");
    }
  }, [router]);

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

  // ── Dynamic list helpers ───────────────────────────────────────────
  function updateItem(list: string[], set: (v: string[]) => void, i: number, val: string) {
    const next = [...list];
    next[i] = val;
    set(next);
  }

  function addItem(list: string[], set: (v: string[]) => void) {
    set([...list, ""]);
  }

  function removeItem(list: string[], set: (v: string[]) => void, i: number) {
    if (list.length === 1) return;
    set(list.filter((_, idx) => idx !== i));
  }

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  // ── Submit ─────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
          cook_time: cookTime || undefined,
          serving_size: servingSize ? parseInt(servingSize) : undefined,
          category,
          tags,
          image_url: imageUrl.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to create recipe");

      setSuccess(true);
      setTimeout(() => router.push(`/recipes/${data.id}`), 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-8">
        <h1 className="text-3xl font-bold text-center text-orange-500 mb-6">
          Create a Recipe
        </h1>

        {success && (
          <div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4 text-green-700 font-medium text-center">
            Recipe posted! Redirecting…
          </div>
        )}

        {error && (
          <p className="text-red-500 text-sm text-center mb-4">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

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
              className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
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
              className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Ingredients <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {ingredients.map((ing, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm w-5 text-right shrink-0">{i + 1}.</span>
                  <input
                    type="text"
                    value={ing}
                    onChange={(e) => updateItem(ingredients, setIngredients, i, e.target.value)}
                    placeholder="e.g. 2 cups flour"
                    className="flex-1 border border-gray-400 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(ingredients, setIngredients, i)}
                    className="text-gray-400 hover:text-red-500 transition text-xl leading-none"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addItem(ingredients, setIngredients)}
              className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-semibold"
            >
              + Add ingredient
            </button>
          </div>

          {/* Steps */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Steps <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {steps.map((step, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-gray-400 text-sm w-5 text-right shrink-0 mt-2">{i + 1}.</span>
                  <textarea
                    value={step}
                    onChange={(e) => updateItem(steps, setSteps, i, e.target.value)}
                    rows={2}
                    placeholder={`Step ${i + 1}…`}
                    className="flex-1 border border-gray-400 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(steps, setSteps, i)}
                    className="text-gray-400 hover:text-red-500 transition text-xl leading-none mt-2"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addItem(steps, setSteps)}
              className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-semibold"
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
                className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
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
                className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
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
              className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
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
                      : "bg-white text-gray-600 border-gray-400 hover:border-orange-500"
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
              className="w-full border border-gray-400 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Submit / Cancel */}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={submitting || success}
              className="flex-1 bg-orange-500 text-white rounded-lg py-2 font-semibold hover:bg-orange-600 transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Posting…" : "Post Recipe"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/feed")}
              disabled={submitting || success}
              className="flex-1 bg-white text-gray-600 border border-gray-400 rounded-lg py-2 font-semibold hover:bg-gray-100 transition disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
