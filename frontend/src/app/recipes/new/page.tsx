"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import CreateRecipeForm from "@/components/CreateRecipeForm";
import { getStoredUser } from "@/lib/api";

export default function CreateRecipePage() {
  const router = useRouter();
  const [user] = useState(() => getStoredUser());

  useEffect(() => {
    if (!localStorage.getItem("token")) router.replace("/login");
  }, [router]);

  if (!user) return null;

  return (
    <AppShell>
      <div className="px-4 py-6 lg:py-8">
        <header className="max-w-3xl mx-auto mb-6">
          <h1 className="font-display text-3xl font-bold">Create recipe</h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">
            Add USDA ingredients — macros are calculated for you
          </p>
        </header>
        <CreateRecipeForm
          onPosted={(id) => router.push(`/recipes/${id}`)}
          onCancel={() => router.push("/feed")}
        />
      </div>
    </AppShell>
  );
}
