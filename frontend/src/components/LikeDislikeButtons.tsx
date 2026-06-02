"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE, authHeaders, getStoredToken } from "@/lib/api";
import { HiHandThumbUp, HiHandThumbDown, HiBookmark } from "react-icons/hi2";

type LikesState = {
  likeCount: number;
  dislikeCount: number;
  userHasLiked: boolean;
  userHasDisliked: boolean;
};

type LikeDislikeButtonsProps = {
  recipeId: number;
  isLoggedIn: boolean;
};

export default function LikeDislikeButtons({
  recipeId,
  isLoggedIn,
}: LikeDislikeButtonsProps) {
  const [likes, setLikes] = useState<LikesState>({
    likeCount: 0,
    dislikeCount: 0,
    userHasLiked: false,
    userHasDisliked: false,
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  const fetchLikes = useCallback(async () => {
    if (!recipeId || recipeId <= 0) return;
    const res = await fetch(`${API_BASE}/api/recipes/${recipeId}/likes`, {
      headers: authHeaders(),
    });
    if (!res.ok) return;
    const data = await res.json();
    setLikes({
      likeCount: data.likeCount,
      dislikeCount: data.dislikeCount,
      userHasLiked: data.userHasLiked,
      userHasDisliked: data.userHasDisliked,
    });
  }, [recipeId]);

  const fetchSaved = useCallback(async () => {
    if (!isLoggedIn || !recipeId) return;
    const res = await fetch(
      `${API_BASE}/api/recipes/${recipeId}/saved-status`,
      { headers: authHeaders() },
    );
    if (!res.ok) return;
    const data = await res.json();
    setSaved(data.isSaved);
  }, [recipeId, isLoggedIn]);

  useEffect(() => {
    fetchLikes();
    fetchSaved();
  }, [fetchLikes, fetchSaved]);

  async function toggle(type: "like" | "dislike") {
    if (!isLoggedIn || !getStoredToken()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/recipes/${recipeId}/${type}`, {
        method: "POST",
        headers: authHeaders(),
      });
      if (res.ok) await fetchLikes();
    } finally {
      setLoading(false);
    }
  }

  async function toggleSave() {
    if (!isLoggedIn || !getStoredToken()) return;
    setSaveLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/recipes/${recipeId}/save`, {
        method: saved ? "DELETE" : "POST",
        headers: authHeaders(),
      });
      if (res.ok) setSaved(!saved);
    } finally {
      setSaveLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={!isLoggedIn || loading}
        onClick={() => toggle("like")}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition cursor-pointer disabled:opacity-50 ${
          likes.userHasLiked
            ? "bg-[var(--accent)] text-white"
            : "btn-ghost hover:border-[var(--accent)] hover:text-[var(--accent)]"
        }`}
      >
        <HiHandThumbUp className="w-5 h-5" />
        <span>{likes.likeCount}</span>
      </button>
      <button
        type="button"
        disabled={!isLoggedIn || loading}
        onClick={() => toggle("dislike")}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition cursor-pointer disabled:opacity-50 ${
          likes.userHasDisliked
            ? "bg-[var(--text-muted)] text-white"
            : "btn-ghost"
        }`}
      >
        <HiHandThumbDown className="w-5 h-5" />
        <span>{likes.dislikeCount}</span>
      </button>
      <button
        type="button"
        disabled={!isLoggedIn || saveLoading}
        onClick={toggleSave}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition cursor-pointer disabled:opacity-50 ${
          saved
            ? "bg-[var(--gold)] text-[var(--bg-base)]"
            : "btn-ghost hover:border-[var(--gold)] hover:text-[var(--gold)]"
        }`}
      >
        <HiBookmark className="w-5 h-5" />
        <span>{saved ? "Saved" : "Save"}</span>
      </button>
      {!isLoggedIn && (
        <p className="text-sm text-[var(--text-muted)]">Log in to interact</p>
      )}
    </div>
  );
}
