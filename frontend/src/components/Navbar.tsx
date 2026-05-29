"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, getStoredUser, isAdmin } from "@/lib/api";
import { useState, useEffect } from "react";

export default function Navbar() {
  const router = useRouter();
  const [currentUser] = useState(() => getStoredUser());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    fetch(`${API_BASE}/api/profile/${currentUser.id}`)
      .then((res) => res.json())
      .then((data) => setAvatarUrl(data.user?.avatarUrl ?? null))
      .catch(() => {});
  }, [currentUser]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }

  return (
    <div className="flex justify-between items-center px-8 py-4 bg-white shadow-sm">
      <Link href="/feed" className="text-xl font-bold text-orange-500">
        RecipeHub
      </Link>
      <div className="flex items-center gap-3">
        <Link href={`/profile/${currentUser?.id}`}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={currentUser?.username ?? ""}
              className="w-10 h-10 rounded-full object-cover border border-gray-200"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-orange-200 flex items-center justify-center">
              <span className="text-orange-600 font-bold text-sm">
                {currentUser?.username?.[0]?.toUpperCase()}
              </span>
            </div>
          )}
        </Link>
        {isAdmin(currentUser) && (
          <Link
            href="/admin"
            className="bg-gray-800 text-white rounded-lg px-4 py-2 font-semibold hover:bg-gray-700 transition"
          >
            Admin
          </Link>
        )}
        <Link
          href="/recipes/new"
          className="bg-orange-500 text-white rounded-lg px-4 py-2 font-semibold hover:bg-orange-600 transition"
        >
          + Create Recipe
        </Link>
        <button
          onClick={handleLogout}
          className="border border-gray-300 rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 transition cursor-pointer"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
