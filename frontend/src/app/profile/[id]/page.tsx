"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { API_BASE, getStoredUser} from "@/lib/api";
import RecipeCard from "@/components/RecipeCard";
import AppShell from "@/components/AppShell";

type Recipe = {
  id: number;
  title: string;
  description: string;
  category: string | null;
  imageUrl: string | null;
  ingredients?: unknown;
  cookTime?: string | null;
  servingSize?: number | null;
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

const CHEF_SKILL_LEVELS = [
  { value: "Beginner", description: "Just learning the basics" },
  { value: "Home Cook", description: "Comfortable with everyday meals" },
  { value: "Experienced Cook", description: "Confident with complex recipes" },
  { value: "Professional Chef", description: "Trained or restaurant experience" },
] as const;

const LEGACY_SKILL_MAP: Record<string, string> = {
  Novice: "Beginner",
  Advanced: "Home Cook",
  Proficient: "Experienced Cook",
  Expert: "Professional Chef",
};

function normalizeSkillLevel(value: string | null | undefined): string {
  if (!value) return "";
  return LEGACY_SKILL_MAP[value] ?? value;
}

const ProfilePage = () => {
  const router = useRouter();
  const params = useParams();
  const profileId = Number(params.id);

  const [currentUser] = useState(() => getStoredUser());
  const [profileUser, setProfileUser] = useState<ProfileUser | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [likedRecipes, setLikedRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"recipes" | "saved" | "liked">(
    "recipes",
  );

  // edit form state
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [cookingExp, setCookingExp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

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
        setCookingExp(normalizeSkillLevel(data.user?.cookingExperience));
        setAvatarUrl(data.user?.avatarUrl ?? "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentUser, router, profileId]);

  async function fetchSaved() {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_BASE}/api/profile/${profileId}/saved`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setSavedRecipes(data.recipes ?? []);
  }

  async function fetchLiked() {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_BASE}/api/profile/${profileId}/liked`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setLikedRecipes(data.recipes ?? []);
  }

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
          avatarUrl: data.user.avatarUrl,
          bio: data.user.bio,
          cookingExperience: data.user.cookingExperience,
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
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-[var(--text-muted)]">Loading profile…</p>
        </div>
      </AppShell>
    );
  }

  if (!profileUser) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-red-400">User not found</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-6 lg:py-8">
        <div className="card-surface p-6 mb-6">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              {profileUser.avatarUrl ? (
                <img
                  src={profileUser.avatarUrl}
                  alt={profileUser.username}
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
                  <span className="text-[var(--accent)] text-xl font-bold">
                    {profileUser.username[0].toUpperCase()}
                  </span>
                </div>
              )}

              <div>
                <h1 className="font-display text-2xl font-bold">
                  {profileUser.username}
                </h1>
                {profileUser.cookingExperience && (
                  <p className="text-sm mt-1 text-[var(--text-secondary)]">
                    Chef skill level:{" "}
                    <span className="text-[var(--accent)] font-semibold">
                      {normalizeSkillLevel(profileUser.cookingExperience)}
                    </span>
                  </p>
                )}
                {profileUser.bio && (
                  <p className="text-[var(--text-secondary)] mt-2">{profileUser.bio}</p>
                )}
              </div>
            </div>

            {isOwner && !editing && (
              <button
                onClick={() => setEditing(true)}
                className="btn-ghost text-sm px-4 py-2 cursor-pointer"
              >
                Edit Profile
              </button>
            )}
          </div>

          {isOwner && editing && (
            <form
              onSubmit={handleSubmit}
              className="mt-6 pt-6 border-t border-[var(--border)] flex flex-col gap-5"
            >
              <h2 className="font-display text-lg font-semibold">Edit profile</h2>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-username"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Username
                </label>
                <input
                  id="profile-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your display name"
                  className="input-field"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-avatar"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Avatar image URL
                </label>
                <input
                  id="profile-avatar"
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/your-photo.jpg"
                  className="input-field"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Bio
                </label>
                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  placeholder="Tell us about yourself…"
                  className="input-field resize-none"
                />
              </div>

              <fieldset className="flex flex-col gap-3">
                <legend className="text-sm font-medium text-[var(--text-secondary)] mb-1">
                  Chef skill level
                </legend>
                {CHEF_SKILL_LEVELS.map(({ value, description }) => (
                  <label
                    key={value}
                    className="flex items-start gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="cookingExp"
                      value={value}
                      checked={cookingExp === value}
                      onChange={(e) => setCookingExp(e.target.value)}
                      className="mt-1"
                    />
                    <span>
                      <span className="font-medium">{value}</span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {description}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>

              {error && <p className="text-red-500 text-sm">{error}</p>}
              {success && (
                <p className="text-green-500 text-sm">Profile updated!</p>
              )}

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-6 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="btn-ghost py-2 px-6 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="flex flex-row gap-5 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("recipes")}
            className={`text-lg font-semibold pb-2 border-b-2 transition cursor-pointer ${
              activeTab === "recipes"
                ? "text-[var(--accent)] border-[var(--accent)]"
                : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]"
            }`}
          >
            Recipes
          </button>
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("saved");
                  fetchSaved();
                }}
                className={`text-lg font-semibold pb-2 border-b-2 transition cursor-pointer ${
                  activeTab === "saved"
                    ? "text-[var(--accent)] border-[var(--accent)]"
                    : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]"
                }`}
              >
                Saved
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("liked");
                  fetchLiked();
                }}
                className={`text-lg font-semibold pb-2 border-b-2 transition cursor-pointer ${
                  activeTab === "liked"
                    ? "text-[var(--accent)] border-[var(--accent)]"
                    : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]"
                }`}
              >
                Liked
              </button>
            </>
          )}
        </div>

        {activeTab === "recipes" && (
          <>
            <p className="font-display text-xl font-semibold mb-4">
              Recipes by {profileUser.username}
            </p>
            {recipes.length === 0 ? (
              <p className="text-[var(--text-muted)]">No recipes posted yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {recipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "saved" && (
          <>
            <p className="font-display text-xl font-semibold mb-4">
              Saved Recipes
            </p>
            {savedRecipes.length === 0 ? (
              <p className="text-[var(--text-muted)]">No saved recipes yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {savedRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "liked" && (
          <>
            <p className="font-display text-xl font-semibold mb-4">
              Liked Recipes
            </p>
            {likedRecipes.length === 0 ? (
              <p className="text-[var(--text-muted)]">No liked recipes yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {likedRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
};

export default ProfilePage;
