"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import CommentList, { type Comment } from "@/components/CommentList";
import CommentInput from "@/components/CommentInput";
import LikeDislikeButtons from "@/components/LikeDislikeButtons";
import { API_BASE, getStoredUser, type AuthUser } from "@/lib/api";

type RecipeAuthor = {
  id: number;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
};

type Recipe = {
  id: number;
  title: string;
  description: string;
  ingredients: unknown;
  steps: unknown;
  cookTime: string | null;
  servingSize: number | null;
  category: string | null;
  tags: string[];
  imageUrl: string | null;
  createdAt: string;
  user: RecipeAuthor;
};

export default function RecipeDetailPage() {
  const params = useParams();
  const recipeId = Number(params.id);

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadComments = useCallback(async () => {
    if (!Number.isInteger(recipeId) || recipeId <= 0) return;

    const res = await fetch(
      `${API_BASE}/api/recipes/${recipeId}/comments`
    );
    if (!res.ok) return;

    const data = await res.json();
    setComments(data.comments);
  }, [recipeId]);

  useEffect(() => {
    setCurrentUser(getStoredUser());
  }, []);

  useEffect(() => {
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      setError("Invalid recipe");
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [recipeRes] = await Promise.all([
          fetch(`${API_BASE}/api/recipes/${recipeId}`),
          loadComments(),
        ]);

        if (!recipeRes.ok) {
          const data = await recipeRes.json().catch(() => ({}));
          setError(data.error || "Recipe not found");
          setRecipe(null);
          return;
        }

        setRecipe(await recipeRes.json());
      } catch {
        setError("Failed to load recipe");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [recipeId, loadComments]);

  function handleCommentAdded(comment: Comment) {
    setComments((prev) => [comment, ...prev]);
  }

  function handleCommentDeleted(commentId: number) {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading recipe...</p>
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">{error || "Recipe not found"}</p>
        <Link href="/feed" className="text-orange-500 hover:underline">
          Back to feed
        </Link>
      </div>
    );
  }

  const ingredients = Array.isArray(recipe.ingredients)
    ? (recipe.ingredients as string[])
    : [];
  const steps = Array.isArray(recipe.steps)
    ? (recipe.steps as string[])
    : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/feed"
          className="text-orange-500 hover:underline text-sm mb-6 inline-block"
        >
          ← Back to feed
        </Link>

        <article className="bg-white rounded-xl shadow-md p-6 mb-8">
          {recipe.imageUrl && (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-64 object-cover rounded-lg mb-4"
            />
          )}

          <h1 className="text-3xl font-bold text-gray-900">{recipe.title}</h1>
          <p className="text-orange-600 font-medium mt-1 hover:cursor-pointer">
            by {recipe.user.username}
          </p>

          {recipe.category && (
            <span className="inline-block mt-2 text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">
              {recipe.category}
            </span>
          )}

          <p className="mt-4 text-gray-700">{recipe.description}</p>

          {(recipe.cookTime || recipe.servingSize) && (
            <p className="mt-2 text-sm text-gray-500">
              {recipe.cookTime && <span>Cook time: {recipe.cookTime}</span>}
              {recipe.cookTime && recipe.servingSize && " · "}
              {recipe.servingSize && (
                <span>Servings: {recipe.servingSize}</span>
              )}
            </p>
          )}

          {ingredients.length > 0 && (
            <section className="mt-6">
              <h2 className="text-xl font-semibold mb-2">Ingredients</h2>
              <ul className="list-disc list-inside text-gray-700 space-y-1">
                {ingredients.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {steps.length > 0 && (
            <section className="mt-6">
              <h2 className="text-xl font-semibold mb-2">Instructions</h2>
              <ol className="list-decimal list-inside text-gray-700 space-y-2">
                {steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </section>
          )}

          <div className="mt-8 pt-6 border-t border-gray-200">
            <LikeDislikeButtons
              recipeId={recipe.id}
              isLoggedIn={Boolean(currentUser)}
            />
          </div>
        </article>

        <section className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">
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
    </div>
  );
}
