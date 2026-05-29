"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import CommentList, { type Comment } from "@/components/CommentList";
import CommentInput from "@/components/CommentInput";
import LikeDislikeButtons from "@/components/LikeDislikeButtons";
import { API_BASE, type AuthUser } from "@/lib/api";

type Recipe = {
  id: number;
  title: string;
  description: string;
  ingredients: string[];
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

  const currentUser: AuthUser | null =
    typeof window !== "undefined"
      ? (() => {
          try {
            return JSON.parse(localStorage.getItem("user") || "null");
          } catch {
            return null;
          }
        })()
      : null;

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/recipes/${id}`),
      fetch(`${API_BASE}/api/recipes/${id}/comments`),
    ])
      .then(async ([recipeRes, commentsRes]) => {
        if (!recipeRes.ok) throw new Error("Recipe not found");
        const recipeData = await recipeRes.json();
        setRecipe(recipeData);

        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData.comments ?? []);
        } else {
          setComments([]);
        }
      })
      .catch((err) => setError(err.message || "Failed to load recipe"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleDelete() {
    if (!confirm("Delete this recipe?")) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_BASE}/api/recipes/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) router.push("/feed");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading…</p>
      </main>
    );
  }

  if (error || !recipe) {
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <p className="text-red-500 text-lg">{error || "Recipe not found"}</p>
        <Link href="/feed" className="text-orange-500 hover:underline font-semibold">
          ← Back to feed
        </Link>
      </main>
    );
  }

  function handleCommentAdded(comment: Comment) {
    setComments((prev) => [comment, ...prev]);
  }

  function handleCommentDeleted(commentId: number) {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Back link */}
        <Link href="/feed" className="text-orange-500 hover:underline text-sm font-semibold">
          ← Back to feed
        </Link>

        <div className="bg-white rounded-xl shadow-md p-8 mt-4">

          {/* Image */}
          {recipe.imageUrl && (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-64 object-cover rounded-lg mb-6"
            />
          )}

          {/* Title + meta */}
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-900">{recipe.title}</h1>
            {currentUser?.id === recipe.user.id && (
              <button
                onClick={handleDelete}
                className="shrink-0 text-sm text-red-500 border border-red-300 rounded-lg px-3 py-1 hover:bg-red-50 transition"
              >
                Delete
              </button>
            )}
          </div>

          <Link href={`/profile/${recipe.user.id}`}>
          <p className="text-gray-500 text-sm mt-1">
            by <span className="font-semibold text-gray-700 hover:underline">{recipe.user.username}</span>
          </p>
          </Link>

          {/* Tags + category */}
          <div className="flex flex-wrap gap-2 mt-3">
            {recipe.category && (
              <span className="bg-orange-100 text-orange-600 text-xs font-semibold px-3 py-1 rounded-full">
                {recipe.category}
              </span>
            )}
            {recipe.tags.map((tag) => (
              <span key={tag} className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>

          {/* Stats */}
          <div className="flex gap-6 mt-4 text-sm text-gray-500">
            {recipe.cookTime && <span>⏱ {recipe.cookTime} min</span>}
            {recipe.servingSize && <span>🍽 {recipe.servingSize} servings</span>}
          </div>

          {/* Description */}
          <p className="mt-5 text-gray-700 leading-relaxed">{recipe.description}</p>

          {/* Ingredients */}
          <div className="mt-6">
            <h2 className="text-xl font-bold text-gray-900 mb-3">Ingredients</h2>
            <ul className="space-y-1">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="flex gap-2 text-gray-700">
                  <span className="text-orange-400 font-bold shrink-0">•</span>
                  {ing}
                </li>
              ))}
            </ul>
          </div>

          {/* Steps */}
          <div className="mt-6">
            <h2 className="text-xl font-bold text-gray-900 mb-3">Steps</h2>
            <ol className="space-y-3">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-3 text-gray-700">
                  <span className="bg-orange-500 text-white text-sm font-bold rounded-full w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <LikeDislikeButtons
              recipeId={recipe.id}
              isLoggedIn={Boolean(currentUser)}
            />
          </div>
        </div>

        <section className="bg-white rounded-xl shadow-md p-8 mt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Comments ({comments.length})
          </h2>

          {currentUser ? (
            <div className="mb-6">
              <CommentInput
                recipeId={recipe.id}
                onCommentAdded={handleCommentAdded}
              />
            </div>
          ) : (
            <p className="text-sm text-gray-500 mb-6">
              <Link href="/login" className="text-orange-500 hover:underline">
                Log in
              </Link>{" "}
              to leave a comment.
            </p>
          )}

          <CommentList
            comments={comments}
            currentUser={currentUser}
            onDeleted={handleCommentDeleted}
          />
        </section>
      </div>
    </main>
  );
}
