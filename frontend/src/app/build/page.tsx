"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import RecipeFindPanel from "@/components/RecipeFindPanel";
import { getStoredUser } from "@/lib/api";

export default function BuildPage() {
  const router = useRouter();
  const [user] = useState(() => getStoredUser());

  useEffect(() => {
    if (!user) router.push("/login");
  }, [user, router]);

  if (!user) return null;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 py-6 lg:py-8">
        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold">Find recipes</h1>
          <p className="text-[var(--text-secondary)] mt-2 max-w-xl">
            Add USDA ingredients you have — see community and Spoonacular recipes you can make
          </p>
        </header>
        <RecipeFindPanel />
      </div>
    </AppShell>
  );
}
