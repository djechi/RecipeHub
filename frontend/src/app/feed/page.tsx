"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Recipe = {
  id: number;
  title: string;
  description: string;
  category: string | null;
  imageUrl: string | null;
  createdAt: string;
  user: { id: number; username: string; avatarUrl: string | null };
};

const FeedPage = () => {
  const router = useRouter();
  const [user] = useState<{ username: string } | null>(() => {
    if (typeof window === "undefined") return null;
    const stored = localStorage.getItem("user");
    if (!stored) return null;
    try {
      return JSON.parse(stored) as { username: string };
    } catch {
      return null;
    }
  });

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetch("http://localhost:8080/api/recipes?limit=20")
      .then((res) => res.json())
      .then((data) => setRecipes(data.recipes ?? []))
      .catch(() => setRecipes([]))
      .finally(() => setLoading(false));
  }, [user, router]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }

  return (
    <div className="w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="flex justify-between items-center px-8 py-4 bg-white shadow-sm">
        <p className="text-xl font-bold text-orange-500">RecipeHub</p>
        <p className="text-gray-600">Welcome, <span className="font-semibold">{user?.username}</span></p>
        <div className="flex gap-3">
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

      {/* Feed */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {loading ? (
          <p className="text-center text-gray-400 mt-20">Loading recipes…</p>
        ) : recipes.length === 0 ? (
          <div className="text-center mt-20">
            <p className="text-gray-400 text-lg">No recipes yet.</p>
            <Link href="/recipes/new" className="text-orange-500 font-semibold hover:underline mt-2 inline-block">
              Be the first to post one!
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {recipes.map((recipe) => (
              <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
                <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden">
                  {/* Image */}
                  <div className="w-full h-44 bg-amber-600 flex items-center justify-center">
                    {recipe.imageUrl ? (
                      <img
                        src={recipe.imageUrl}
                        alt={recipe.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-white text-sm opacity-70">No image</span>
                    )}
                  </div>
                  {/* Info */}
                  <div className="p-4">
                    {recipe.category && (
                      <span className="text-xs font-semibold text-orange-500 uppercase tracking-wide">
                        {recipe.category}
                      </span>
                    )}
                    <p className="font-bold text-gray-900 mt-1 text-lg leading-tight">{recipe.title}</p>
                    <p className="text-sm text-gray-500 mt-1">by {recipe.user.username}</p>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{recipe.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedPage;
