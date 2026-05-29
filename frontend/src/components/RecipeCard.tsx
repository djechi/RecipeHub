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

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link href={`/recipes/${recipe.id}`}>
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden">
        <div className="w-full h-44 bg-amber-600 flex items-center justify-center">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="object-cover w-full h-full"
            />
          ) : (
            <span className="text-white text-sm opacity-70">No image</span>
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
          <p className="text-sm text-gray-500 mt-1">
            by {recipe.user.username}
          </p>
          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
            {recipe.description}
          </p>
        </div>
      </div>
    </Link>
  );
}
