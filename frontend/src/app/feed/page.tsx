"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, getStoredUser, isAdmin } from "@/lib/api";

const FeedPage = () => {
  const router = useRouter();
  const [recipes, setRecipes] = useState<
    { id: number; title: string; description: string; user: { username: string } }[]
  >([]);

  const [user] = useState(() => getStoredUser());

  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;

    fetch(`${API_BASE}/api/recipes`)
      .then((res) => res.json())
      .then((data) => {
        if (data.recipes) setRecipes(data.recipes);
      })
      .catch(() => {});
  }, [user]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }

  return (
    <div className="w-full h-full flex justify-center items-center flex-col">
      <p className="text-2xl my-2"> Welcome {user?.username}</p>
      <div className="flex gap-3">
        {isAdmin(user) && (
          <Link
            href="/admin"
            className="bg-gray-800 text-white rounded-2xl px-4 h-10 flex items-center hover:bg-gray-700"
          >
            Admin
          </Link>
        )}
        <button
          onClick={handleLogout}
          className="bg-orange-500 rounded-2xl w-20 h-10 hover:bg-gray-500 cursor-pointer"
        >
          Logout
        </button>
      </div>
      <p className="text-4xl my-5">Feed Page</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 my-5 gap-8 max-w-6xl px-4">
        {recipes.length === 0 ? (
          <p className="text-gray-500 col-span-full text-center">
            No recipes yet. Create one to get started!
          </p>
        ) : (
          recipes.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipe/${recipe.id}`}
              className="flex flex-col items-center hover:opacity-90 transition"
            >
              <div className="w-50 h-50 min-w-[12rem] min-h-[12rem] bg-amber-600 rounded-2xl flex justify-center items-center">
                <p className="text-white font-medium px-2 text-center">
                  {recipe.title}
                </p>
              </div>
              <p className="font-semibold mt-2">{recipe.title}</p>
              <p className="text-gray-600 text-sm">{recipe.description}</p>
              <p className="text-orange-500 text-sm">by {recipe.user.username}</p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export default FeedPage;
