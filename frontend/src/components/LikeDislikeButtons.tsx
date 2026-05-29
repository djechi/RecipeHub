"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE, authHeaders, getStoredToken } from "@/lib/api";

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
      {
        headers: authHeaders(),
      },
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

      if (res.ok) {
        await fetchLikes();
      }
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

  const likeActive = likes.userHasLiked;
  const dislikeActive = likes.userHasDisliked;

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        disabled={!isLoggedIn || loading}
        onClick={() => toggle("like")}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          likeActive
            ? "bg-orange-500 text-white border-orange-500"
            : "border-gray-300 hover:border-orange-500 hover:text-orange-500"
        }`}
      >
        <span>👍</span>
        <span>{likes.likeCount}</span>
      </button>
      <button
        type="button"
        disabled={!isLoggedIn || loading}
        onClick={() => toggle("dislike")}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          dislikeActive
            ? "bg-gray-700 text-white border-gray-700"
            : "border-gray-300 hover:border-gray-500"
        }`}
      >
        <span>👎</span>
        <span>{likes.dislikeCount}</span>
      </button>

      <button
        type="button"
        disabled={!isLoggedIn || saveLoading}
        onClick={toggleSave}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          saved
            ? "bg-blue-500 text-white border-blue-500"
            : "border-gray-300 hover:border-blue-500 hover:text-blue-500"
        }`}
      >
        <span>💾</span>
        <span>{saved ? "Saved" : "Save"}</span>
      </button>
      {!isLoggedIn && (
        <p className="text-sm text-gray-500">Log in to like or dislike</p>
      )}
    </div>
  );
}
