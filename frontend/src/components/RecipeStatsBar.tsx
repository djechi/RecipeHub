import {
  getRecipeMacros,
  formatMacro,
  formatPrice,
  parseIngredientsPayload,
} from "@/lib/recipeUtils";

type RecipeStatsBarProps = {
  ingredients: unknown;
  servingSize?: number | null;
  cookTime?: string | null;
  compact?: boolean;
};

export default function RecipeStatsBar({
  ingredients: raw,
  servingSize,
  cookTime,
  compact = false,
}: RecipeStatsBarProps) {
  const { items } = parseIngredientsPayload(raw);
  const macros = getRecipeMacros(raw);
  const hasNutrition =
    macros.calories > 0 || macros.protein > 0 || macros.totalPrice > 0;

  if (!hasNutrition && !servingSize && !cookTime && items.length === 0) return null;

  const perServing = servingSize && servingSize > 0 ? servingSize : 1;

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "" : "mt-3"}`}>
      {macros.totalPrice > 0 && (
        <span className="stat-pill stat-pill-price">
          💰 {formatPrice(macros.totalPrice)}
          {!compact && servingSize
            ? ` · ${formatPrice(macros.totalPrice / perServing)}/srv`
            : ""}
        </span>
      )}
      {macros.calories > 0 && (
        <span className="stat-pill stat-pill-macro">
          🔥 {formatMacro(macros.calories / perServing, "")} cal
          {!compact && servingSize && servingSize > 1 ? "/srv" : ""}
        </span>
      )}
      {macros.protein > 0 && (
        <span className="stat-pill stat-pill-macro">
          P {formatMacro(macros.protein / perServing)}
        </span>
      )}
      {macros.carbs > 0 && (
        <span className="stat-pill stat-pill-macro">
          C {formatMacro(macros.carbs / perServing)}
        </span>
      )}
      {macros.fat > 0 && (
        <span className="stat-pill stat-pill-macro">
          F {formatMacro(macros.fat / perServing)}
        </span>
      )}
      {servingSize != null && servingSize > 0 && (
        <span className="stat-pill stat-pill-serving">
          🍽 {servingSize} {servingSize === 1 ? "serving" : "servings"}
        </span>
      )}
      {cookTime && (
        <span className="stat-pill stat-pill-time">⏱ {cookTime} min</span>
      )}
    </div>
  );
}
