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
        },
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
        placeholder="Share your thoughts…"
        rows={3}
        className="input-field resize-none"
        required
      />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading || !text.trim()}
        className="self-end btn-primary px-5 py-2 text-sm cursor-pointer"
      >
        {loading ? "Posting…" : "Post comment"}
      </button>
    </form>
  );
}
