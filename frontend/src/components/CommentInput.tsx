"use client";

import { useState } from "react";
import { API_BASE, authHeaders } from "@/lib/api";
import type { Comment } from "./CommentList";

type CommentInputProps = {
  recipeId: number;
  onCommentAdded: (comment: Comment) => void;
};

export default function CommentInput({
  recipeId,
  onCommentAdded,
}: CommentInputProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setError("");
    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE}/api/recipes/${recipeId}/comments`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ text: trimmed }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to post comment");
        return;
      }

      onCommentAdded(data as Comment);
      setText("");
    } catch {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write a comment..."
        rows={3}
        className="border border-gray-300 rounded-lg px-4 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-orange-500"
        required
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading || !text.trim()}
        className="self-end bg-orange-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-orange-600 transition disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Posting..." : "Post comment"}
      </button>
    </form>
  );
}
