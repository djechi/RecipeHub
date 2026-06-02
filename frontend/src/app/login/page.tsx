"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import { API_BASE } from "@/lib/api";

const LoginPage = () => {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isRegister
      ? `${API_BASE}/api/auth/register`
      : `${API_BASE}/api/auth/login`;

    const body = isRegister
      ? { username: form.username, email: form.email, password: form.password }
      : { email: form.email, password: form.password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      router.push("/feed");
    } catch {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 border-r border-[var(--border)] relative overflow-hidden">
        <div className="absolute inset-0 bg-[var(--gradient-card)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[var(--gradient-hero)] flex items-center justify-center text-2xl">
              🍳
            </span>
            <span className="font-display text-2xl font-bold">RecipeHub</span>
          </div>
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-4xl font-bold leading-tight">
            Build meals from what&apos;s in your pantry
          </h1>
          <p className="text-[var(--text-secondary)] mt-4 leading-relaxed">
            Pick ingredients like PCPartPicker, discover recipes you can make,
            track cost & macros, and share with a community of home cooks.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <span className="text-[var(--mint)]">✓</span> Ingredient-based recipe matching
            </li>
            <li className="flex items-center gap-2">
              <span className="text-[var(--gold)]">✓</span> Price & nutrition per serving
            </li>
            <li className="flex items-center gap-2">
              <span className="text-[var(--accent)]">✓</span> Social feed — post, like & comment
            </li>
          </ul>
        </div>
        <p className="relative z-10 text-xs text-[var(--text-muted)]">
          CS110 Final Project · Aaron, DJ & Brandon
        </p>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 justify-center mb-8">
            <span className="w-10 h-10 rounded-xl bg-[var(--gradient-hero)] flex items-center justify-center text-xl">
              🍳
            </span>
            <span className="font-display text-xl font-bold">RecipeHub</span>
          </div>

          <div className="card-surface p-8">
            <h2 className="font-display text-2xl font-semibold text-center">
              {isRegister ? "Join the kitchen" : "Welcome back"}
            </h2>
            <p className="text-center text-[var(--text-muted)] text-sm mt-1 mb-6">
              {isRegister
                ? "Create your account and start sharing"
                : "Log in to discover & share recipes"}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {isRegister && (
                <input
                  type="text"
                  placeholder="Username"
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  className="input-field"
                  required
                />
              )}
              <input
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                className="input-field"
                required
              />

              {error && (
                <p className="text-red-400 text-sm text-center">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 cursor-pointer"
              >
                {loading
                  ? "Please wait…"
                  : isRegister
                    ? "Create account"
                    : "Log in"}
              </button>
            </form>

            <p className="text-center text-[var(--text-muted)] text-sm mt-5">
              {isRegister ? "Already have an account?" : "New here?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                }}
                className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
              >
                {isRegister ? "Log in" : "Sign up"}
              </button>
            </p>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--border)]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-[var(--bg-card)] text-[var(--text-muted)]">
                  or continue with
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                window.location.href = `${API_BASE}/api/auth/google`;
              }}
              className="w-full btn-ghost py-3 flex items-center justify-center gap-2 cursor-pointer"
            >
              <FcGoogle className="w-5 h-5" />
              Google
            </button>
          </div>

          <p className="text-center text-xs text-[var(--text-muted)] mt-6">
            By continuing you agree to share delicious recipes responsibly 🍽️
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
