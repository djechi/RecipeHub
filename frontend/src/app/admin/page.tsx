"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, authHeaders, getStoredToken, getStoredUser, isAdmin } from "@/lib/api";

type Stats = {
  totalUsers: number;
  totalRecipes: number;
  totalComments: number;
  mostLikedRecipe: { id: number; title: string; likeCount: number } | null;
};

type AdminUser = {
  id: number;
  username: string;
  email: string;
  role: string;
  active: boolean;
};

type AdminRecipe = {
  id: number;
  title: string;
  author: string;
  likeCount: number;
};

type AdminComment = {
  id: number;
  body: string;
  author: string;
  recipeTitle: string;
  recipeId: number;
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [recipes, setRecipes] = useState<AdminRecipe[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);

  const loadDashboard = useCallback(async () => {
    const [statsRes, usersRes, recipesRes, commentsRes] = await Promise.all([
      fetch(`${API_BASE}/api/admin/stats`, { headers: authHeaders() }),
      fetch(`${API_BASE}/api/admin/users`, { headers: authHeaders() }),
      fetch(`${API_BASE}/api/admin/recipes`, { headers: authHeaders() }),
      fetch(`${API_BASE}/api/admin/comments`, { headers: authHeaders() }),
    ]);

    if (
      statsRes.status === 403 ||
      usersRes.status === 403 ||
      recipesRes.status === 403 ||
      commentsRes.status === 403
    ) {
      throw new Error("forbidden");
    }

    if (!statsRes.ok || !usersRes.ok || !recipesRes.ok || !commentsRes.ok) {
      throw new Error("Failed to load admin data");
    }

    const [statsData, usersData, recipesData, commentsData] = await Promise.all([
      statsRes.json(),
      usersRes.json(),
      recipesRes.json(),
      commentsRes.json(),
    ]);

    setStats(statsData);
    setUsers(usersData.users);
    setRecipes(recipesData.recipes);
    setComments(commentsData.comments);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    const user = getStoredUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (!isAdmin(user)) {
      router.replace("/feed");
      return;
    }

    loadDashboard()
      .then(() => setAuthorized(true))
      .catch((err) => {
        if (err.message === "forbidden") {
          router.replace("/feed");
          return;
        }
        setError("Failed to load dashboard");
      })
      .finally(() => setLoading(false));
  }, [router, loadDashboard]);

  async function handleBan(userId: number) {
    if (!confirm("Ban this user? They will not be able to log in.")) return;

    const res = await fetch(`${API_BASE}/api/admin/users/${userId}/ban`, {
      method: "PATCH",
      headers: authHeaders(),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to ban user");
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: false } : u))
    );
    if (stats) {
      setStats({ ...stats, totalUsers: stats.totalUsers });
    }
  }

  async function handleDeleteRecipe(recipeId: number) {
    if (!confirm("Delete this recipe permanently?")) return;

    const res = await fetch(`${API_BASE}/api/admin/recipes/${recipeId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete recipe");
      return;
    }

    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    if (stats) {
      setStats({
        ...stats,
        totalRecipes: Math.max(0, stats.totalRecipes - 1),
      });
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!confirm("Delete this comment?")) return;

    const res = await fetch(`${API_BASE}/api/admin/comments/${commentId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete comment");
      return;
    }

    setComments((prev) => prev.filter((c) => c.id !== commentId));
    if (stats) {
      setStats({
        ...stats,
        totalComments: Math.max(0, stats.totalComments - 1),
      });
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading admin dashboard...</p>
      </div>
    );
  }

  if (!authorized || error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-500">{error || "Access denied"}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">RecipeHub moderation</p>
          </div>
          <Link
            href="/feed"
            className="text-orange-500 hover:underline text-sm font-medium"
          >
            ← Back to feed
          </Link>
        </div>

        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            <StatCard label="Total Users" value={stats.totalUsers} />
            <StatCard label="Total Recipes" value={stats.totalRecipes} />
            <StatCard label="Total Comments" value={stats.totalComments} />
            <StatCard
              label="Most Liked Recipe"
              value={
                stats.mostLikedRecipe
                  ? `${stats.mostLikedRecipe.title} (${stats.mostLikedRecipe.likeCount})`
                  : "—"
              }
              small
            />
          </div>
        )}

        <section className="bg-white rounded-xl shadow-md p-6 mb-8 overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Users</h2>
          <table className="w-full text-sm text-left">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 pr-4">Username</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-gray-100">
                  <td className="py-3 pr-4 font-medium text-black">{user.username}</td>
                  <td className="py-3 pr-4 text-black">{user.email}</td>
                  <td className="py-3 pr-4 text-black">
                    <span
                      className={
                        user.role === "admin"
                          ? "text-orange-600 font-medium"
                          : ""
                      }
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {user.active ? (
                      <span className="text-green-600">Active</span>
                    ) : (
                      <span className="text-red-500">Banned</span>
                    )}
                  </td>
                  <td className="py-3">
                    {user.active && user.role !== "admin" ? (
                      <button
                        type="button"
                        onClick={() => handleBan(user.id)}
                        className="text-red-500 hover:underline cursor-pointer"
                      >
                        Ban
                      </button>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white rounded-xl shadow-md p-6 mb-8 overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Recipes</h2>
          <table className="w-full text-sm text-left">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Author</th>
                <th className="py-2 pr-4">Likes</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recipes.map((recipe) => (
                <tr key={recipe.id} className="border-b border-gray-100">
                  <td className="py-3 pr-4 font-medium text-black">{recipe.title}</td>
                  <td className="py-3 pr-4 text-black">{recipe.author}</td>
                  <td className="py-3 pr-4 text-black">{recipe.likeCount}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipe(recipe.id)}
                      className="text-red-500 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white rounded-xl shadow-md p-6 overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Comments</h2>
          <table className="w-full text-sm text-left">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 pr-4">Body</th>
                <th className="py-2 pr-4">Author</th>
                <th className="py-2 pr-4">Recipe</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {comments.map((comment) => (
                <tr key={comment.id} className="border-b border-gray-100">
                  <td className="py-3 pr-4 max-w-xs truncate text-black">{comment.body}</td>
                  <td className="py-3 pr-4 text-black">{comment.author}</td>
                  <td className="py-3 pr-4 text-black">{comment.recipeTitle}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-red-500 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  small = false,
}: {
  label: string;
  value: string | number;
  small?: boolean;
}) {
  return (
    <div className="bg-white rounded-xl shadow-md p-5">
      <p className="text-gray-500 text-sm">{label}</p>
      <p
        className={`mt-2 font-bold text-gray-900 ${small ? "text-lg" : "text-3xl"}`}
      >
        {value}
      </p>
    </div>
  );
}
