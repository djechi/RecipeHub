"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import RecipeStatsBar from "@/components/RecipeStatsBar";
import { timeAgo } from "@/lib/recipeUtils";
import { HiChatBubbleLeft, HiHeart, HiBookmark } from "react-icons/hi2";
import { API_BASE, authHeaders, getStoredToken } from "@/lib/api";

export type FeedRecipe = {
  id: number;
  title: string;
  description: string;
  category: string | null;
  imageUrl: string | null;
  ingredients: unknown;
  cookTime: string | null;
  servingSize: number | null;
  createdAt: string;
  likeCount?: number;
  commentCount?: number;
  user: { id: number; username: string; avatarUrl: string | null };
};

type FeedPostProps = {
  recipe: FeedRecipe;
  matchPercent?: number | null;
  index?: number;
};

export default function FeedPost({ recipe, matchPercent, index = 0 }: FeedPostProps) {
  const [likeCount, setLikeCount] = useState(recipe.likeCount ?? 0);
  const [userHasLiked, setUserHasLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);

  useEffect(() => {
    if (!getStoredToken()) return;
    fetch(`${API_BASE}/api/recipes/${recipe.id}/likes`, { headers: authHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setLikeCount(data.likeCount);
          setUserHasLiked(data.userHasLiked);
        }
      });
  }, [recipe.id]);

  async function handleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!getStoredToken() || likeLoading) return;
    const wasLiked = userHasLiked;
    setUserHasLiked(!wasLiked);
    setLikeCount((prev) => (wasLiked ? prev - 1 : prev + 1));
    setLikeLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/recipes/${recipe.id}/like`, {
        method: "POST",
        headers: authHeaders(),
      });
      if (res.ok) {
        const likesRes = await fetch(`${API_BASE}/api/recipes/${recipe.id}/likes`, {
          headers: authHeaders(),
        });
        if (likesRes.ok) {
          const data = await likesRes.json();
          setLikeCount(data.likeCount);
          setUserHasLiked(data.userHasLiked);
        }
      } else {
        setUserHasLiked(wasLiked);
        setLikeCount((prev) => (wasLiked ? prev + 1 : prev - 1));
      }
    } catch {
      setUserHasLiked(wasLiked);
      setLikeCount((prev) => (wasLiked ? prev + 1 : prev - 1));
    } finally {
      setLikeLoading(false);
    }
  }

  return (
    <article
      className="card-surface overflow-hidden animate-fade-up"
      style={{ animationDelay: `${index * 60}ms`, opacity: 0 }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-4 pb-3">
        <Link href={`/profile/${recipe.user.id}`} className="shrink-0">
          {recipe.user.avatarUrl ? (
            <img
              src={recipe.user.avatarUrl}
              alt=""
              className="w-10 h-10 rounded-full object-cover ring-2 ring-[var(--border)]"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)] font-bold">
              {recipe.user.username[0]?.toUpperCase()}
            </div>
          )}
        </Link>
        <div className="flex-1 min-w-0">
          <Link
            href={`/profile/${recipe.user.id}`}
            className="font-semibold text-sm hover:text-[var(--accent)] transition"
          >
            {recipe.user.username}
          </Link>
          <p className="text-xs text-[var(--text-muted)]">
            {timeAgo(recipe.createdAt)}
            {recipe.category && (
              <>
                {" · "}
                <span className="text-[var(--accent)]">{recipe.category}</span>
              </>
            )}
          </p>
        </div>
        {matchPercent != null && matchPercent > 0 && (
          <span
            className={`stat-pill shrink-0 ${
              matchPercent === 100
                ? "stat-pill-macro"
                : "stat-pill-serving"
            }`}
          >
            {matchPercent === 100 ? "✓ Can make" : `${matchPercent}% match`}
          </span>
        )}
      </div>

      {/* Image */}
      <Link href={`/recipes/${recipe.id}`} className="block">
        <div className="relative aspect-[16/10] bg-[var(--bg-elevated)]">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-elevated)]">
              <span className="text-5xl opacity-40">🍽️</span>
            </div>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 pt-3">
        <Link href={`/recipes/${recipe.id}`}>
          <h3 className="font-display font-semibold text-xl leading-tight hover:text-[var(--accent)] transition">
            {recipe.title}
          </h3>
        </Link>
        <p className="text-[var(--text-secondary)] text-sm mt-2 line-clamp-3 leading-relaxed">
          {recipe.description}
        </p>

        <RecipeStatsBar
          ingredients={recipe.ingredients}
          servingSize={recipe.servingSize}
          cookTime={recipe.cookTime}
          compact
        />

        {/* Engagement row */}
        <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={handleLike}
            disabled={likeLoading}
            className={`flex items-center gap-1.5 text-sm transition disabled:opacity-50 cursor-pointer ${
              userHasLiked
                ? "text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--accent)]"
            }`}
          >
            <HiHeart className="w-5 h-5" />
            <span>{likeCount}</span>
          </button>
          <Link
            href={`/recipes/${recipe.id}#comments`}
            className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--mint)] transition"
          >
            <HiChatBubbleLeft className="w-5 h-5" />
            <span>{recipe.commentCount ?? 0}</span>
          </Link>
          <Link
            href={`/recipes/${recipe.id}`}
            className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--gold)] transition ml-auto"
          >
            <HiBookmark className="w-5 h-5" />
            <span>View recipe</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
