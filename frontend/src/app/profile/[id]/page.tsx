"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { API_BASE, getStoredUser } from "@/lib/api";

type Recipe = {
  id: number;
  title: string;
  description: string;
  category: string | null;
  imageUrl: string | null;
  createdAt: string;
  user: { id: number; username: string; avatarUrl: string | null };
};

type ProfileUser = {
  id: number;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  cookingExperience: string | null;
  createdAt: string;
};

const ProfilePage = () => {
  const router = useRouter();
  const params = useParams();
  const profileId = Number(params.id);

  const [currentUser] = useState(() => getStoredUser());
  const [profileUser, setProfileUser] = useState<ProfileUser | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [cookingExp, setCookingExp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const isOwner = currentUser?.id === profileId;

  useEffect(() => {
    if (!currentUser) {
      router.push("/login");
      return;
    }

    fetch(`${API_BASE}/api/profile/${profileId}`)
      .then((res) => res.json())
      .then((data) => {
        setProfileUser(data.user);
        setRecipes(data.recipes ?? []);
        setUsername(data.user?.username ?? "");
        setBio(data.user?.bio ?? "");
        setCookingExp(data.user?.cookingExperience ?? "");
        setAvatarUrl(data.user?.avatarUrl ?? "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentUser, router, profileId]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/profile/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: username.trim() || undefined,
          avatarUrl: avatarUrl || undefined,
          bio: bio || undefined,
          cookingExperience: cookingExp || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...storedUser,
          username: data.user.username,
        }),
      );
      setProfileUser(data.user);
      setSuccess(true);
      setEditing(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading profile...</p>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-500">User not found</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-gray-50">
      <div className="flex justify-between items-center px-8 py-4 bg-white shadow-sm">
        <Link href="/feed" className="text-xl font-bold text-orange-500">
          RecipeHub
        </Link>
        <div className="flex gap-3">
          <Link
            href="/recipes/new"
            className="bg-orange-500 text-white rounded-lg px-4 py-2 font-semibold hover:bg-orange-600 transition"
          >
            + Create Recipe
          </Link>
          <button
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              router.push("/login");
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 transition cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              {profileUser.avatarUrl ? (
                <img
                  src={profileUser.avatarUrl}
                  alt={profileUser.username}
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-orange-200 flex items-center justify-center">
                  <span className="text-orange-600 text-xl font-bold">
                    {profileUser.username[0].toUpperCase()}
                  </span>
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {profileUser.username}
                </h1>
                {profileUser.cookingExperience && (
                  <p className="text-sm text-orange-500 mt-1">
                    {profileUser.cookingExperience}
                  </p>
                )}
                {profileUser.bio && (
                  <p className="text-gray-600 mt-2">{profileUser.bio}</p>
                )}
              </div>
            </div>

            {isOwner && !editing && (
              <button
                onClick={() => setEditing(true)}
                className="border border-gray-300 rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 transition cursor-pointer text-sm"
              >
                Edit Profile
              </button>
            )}
          </div>

          {isOwner && editing && (
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Avatar image URL"
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="Tell us about yourself…"
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
              <div className="flex flex-col gap-2">
                {["Novice", "Advanced", "Proficient", "Expert"].map((level) => (
                  <label
                    key={level}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="cookingExp"
                      value={level}
                      checked={cookingExp === level}
                      onChange={(e) => setCookingExp(e.target.value)}
                    />
                    <span>{level}</span>
                  </label>
                ))}
              </div>

              {error && <p className="text-red-500 text-sm">{error}</p>}
              {success && (
                <p className="text-green-500 text-sm">Profile updated!</p>
              )}

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-orange-500 text-white rounded-lg py-2 px-6 font-semibold hover:bg-orange-600 transition disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="border border-gray-300 rounded-lg py-2 px-6 text-gray-600 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-xl font-semibold text-gray-900 mb-4">
          Recipes by {profileUser.username}
        </p>
        {recipes.length === 0 ? (
          <p className="text-gray-400">No recipes posted yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {recipes.map((recipe) => (
              <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
                <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden">
                  <div className="w-full h-44 bg-amber-600 flex items-center justify-center">
                    {recipe.imageUrl ? (
                      <img
                        src={recipe.imageUrl}
                        alt={recipe.title}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <span className="text-white text-sm opacity-70">
                        No image
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    {recipe.category && (
                      <span className="text-xs font-semibold text-orange-500 uppercase tracking-wide">
                        {recipe.category}
                      </span>
                    )}
                    <p className="font-bold text-gray-900 mt-1 text-lg leading-tight">
                      {recipe.title}
                    </p>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {recipe.description}
                    </p>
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

export default ProfilePage;
