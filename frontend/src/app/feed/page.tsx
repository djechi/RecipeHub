"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, getStoredUser } from "@/lib/api";
import RecipeCard from "@/components/RecipeCard";
import Navbar from "@/components/Navbar";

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
  const [user] = useState(() => getStoredUser());
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    fetch(`${API_BASE}/api/recipes`)
      .then((res) => res.json())
      .then((data) => {
        setRecipes(data.recipes ?? []);
      })
      .catch(() => setRecipes([]))
      .finally(() => setLoading(false));
  }, [user, router]);

  return (
    <div className="w-full min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {loading ? (
          <p className="text-center text-gray-400 mt-20">Loading recipes...</p>
        ) : recipes.length === 0 ? (
          <div className="text-center mt-20">
            <p className="text-gray-400 text-lg">No recipes yet.</p>
            <Link
              href="/recipes/new"
              className="text-orange-500 font-semibold hover:underline mt-2 inline-block"
            >
              Be the first to post one!
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedPage;
