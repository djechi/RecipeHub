"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_BASE, AuthUser, getStoredUser, isAdmin } from "@/lib/api";
import {
  HiHome,
  HiMagnifyingGlass,
  HiPlus,
  HiUser,
  HiArrowRightOnRectangle,
  HiShieldCheck,
} from "react-icons/hi2";

const NAV = [
  { href: "/feed", label: "Feed", icon: HiHome },
  { href: "/build", label: "Find recipes", icon: HiMagnifyingGlass },
  { href: "/recipes/new", label: "Create", icon: HiPlus },
] as const;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setCurrentUser(getStoredUser());
  }, []);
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
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-[72px] xl:w-56 shrink-0 glass border-r border-[var(--border)] fixed left-0 top-0 bottom-0 z-40">
        <Link
          href="/feed"
          className="flex items-center gap-2 px-4 xl:px-5 py-5 border-b border-[var(--border)]"
        >
          <span className="w-9 h-9 rounded-xl bg-[var(--gradient-hero)] flex items-center justify-center text-lg shrink-0">
            ðŸ³
          </span>
          <span className="font-display font-semibold text-lg hidden xl:block bg-[var(--gradient-hero)] bg-clip-text text-transparent">
            RecipeHub
          </span>
        </Link>

        <nav className="flex-1 flex flex-col gap-1 p-3 mt-2">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href ||
              (href !== "/feed" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="font-medium hidden xl:block">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border)] flex flex-col gap-2">
          {isAdmin(currentUser) && (
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--violet)] hover:bg-white/5 transition"
            >
              <HiShieldCheck className="w-5 h-5 shrink-0" />
              <span className="text-sm hidden xl:block">Admin</span>
            </Link>
          )}
          <Link
            href={`/profile/${currentUser?.id}`}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt=""
                className="w-8 h-8 rounded-full object-cover ring-2 ring-[var(--border-strong)]"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)] font-bold text-sm">
                {currentUser?.username?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <span className="text-sm font-medium truncate hidden xl:block">
              {currentUser?.username ?? "Profile"}
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer w-full"
          >
            <HiArrowRightOnRectangle className="w-5 h-5 shrink-0" />
            <span className="text-sm hidden xl:block">Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-[var(--border)] flex justify-around py-2 px-2 safe-area-pb">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== "/feed" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-medium transition ${
                active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="w-6 h-6" />
              {label}
            </Link>
          );
        })}
        <Link
          href={`/profile/${currentUser?.id}`}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-medium ${
            pathname.startsWith("/profile")
              ? "text-[var(--accent)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <HiUser className="w-6 h-6" />
          Profile
        </Link>
      </nav>

      <main className="flex-1 lg:ml-[72px] xl:ml-56 pb-20 lg:pb-0 min-h-screen">
        {children}
      </main>
    </div>
  );
}
