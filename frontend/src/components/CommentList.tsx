"use client";

import { API_BASE, authHeaders, isAdmin, type AuthUser } from "@/lib/api";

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

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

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
      <p className="text-gray-500 text-sm py-4 text-center">
        No comments yet. Be the first to share your thoughts!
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
            className="border border-gray-200 rounded-lg p-4 bg-gray-50"
          >
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold text-orange-600">
                  {comment.username}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatTimestamp(comment.createdAt)}
                </p>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(comment.id)}
                  className="text-xs text-red-500 hover:underline cursor-pointer shrink-0"
                >
                  Delete
                </button>
              )}
            </div>
            <p className="mt-2 text-gray-800 whitespace-pre-wrap">
              {comment.body}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
