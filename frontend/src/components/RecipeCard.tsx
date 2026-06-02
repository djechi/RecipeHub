import Link from "next/link";
import RecipeStatsBar from "@/components/RecipeStatsBar";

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

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link href={`/recipes/${recipe.id}`} className="block group">
      <div className="card-surface overflow-hidden h-full">
        <div className="relative aspect-[4/3] bg-[var(--bg-elevated)] overflow-hidden">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="object-cover w-full h-full group-hover:scale-105 transition duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl opacity-30">
              🍽️
            </div>
          )}
          {recipe.category && (
            <span className="absolute top-3 left-3 stat-pill stat-pill-serving text-[10px]">
              {recipe.category}
            </span>
          )}
        </div>
        <div className="p-4">
          <p className="font-display font-semibold text-lg leading-tight group-hover:text-[var(--accent)] transition">
            {recipe.title}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            by {recipe.user.username}
          </p>
          <p className="text-sm text-[var(--text-secondary)] mt-2 line-clamp-2">
            {recipe.description}
          </p>
          {recipe.ingredients != null && (
            <RecipeStatsBar
              ingredients={recipe.ingredients}
              servingSize={recipe.servingSize}
              cookTime={recipe.cookTime}
              compact
            />
          )}
        </div>
      </div>
    </Link>
  );
}
