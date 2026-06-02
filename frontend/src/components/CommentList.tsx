"use client";

import { API_BASE, authHeaders, isAdmin, type AuthUser } from "@/lib/api";
import { timeAgo } from "@/lib/recipeUtils";

export type Comment = {
  id: number;
  body: string;
  createdAt: string;
  userId: number;
  username: string;
};

type CommentListProps = {
  comments: Comment[];
  currentUser: AuthUser | null;
  onDeleted: (commentId: number) => void;
};

export default function CommentList({
  comments,
  currentUser,
  onDeleted,
}: CommentListProps) {
  async function handleDelete(commentId: number) {
    const res = await fetch(`${API_BASE}/api/comments/${commentId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete comment");
      return;
    }
    onDeleted(commentId);
  }

  if (comments.length === 0) {
    return (
      <p className="text-[var(--text-muted)] text-sm py-6 text-center">
        No comments yet — start the conversation!
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {comments.map((comment) => {
        const canDelete =
          currentUser &&
          (currentUser.id === comment.userId || isAdmin(currentUser));

        return (
          <li
            key={comment.id}
            className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)]"
          >
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold text-[var(--accent)] text-sm">
                  {comment.username}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {timeAgo(comment.createdAt)}
                </p>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(comment.id)}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              )}
            </div>
            <p className="mt-2 text-[var(--text-secondary)] text-sm whitespace-pre-wrap leading-relaxed">
              {comment.body}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
