"use client";

import type { IngredientItem } from "@/lib/recipeUtils";
import {
  getIngredientScaledMacros,
  getRecipeMacros,
  formatMacro,
  buildIngredientsPayload,
} from "@/lib/recipeUtils";

type RecipeMacroSummaryProps = {
  ingredients: IngredientItem[];
  servingSize?: number;
};

export default function RecipeMacroSummary({
  ingredients,
  servingSize = 1,
}: RecipeMacroSummaryProps) {
  const filled = ingredients.filter((i) => i.name.trim());
  const macros = getRecipeMacros(buildIngredientsPayload(filled));
  const servings = servingSize > 0 ? servingSize : 1;

  if (filled.length === 0) return null;

  return (
    <div className="card-surface nutrition-panel p-5 space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-[var(--nutrition)]">
          Recipe nutrition
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Combined from {filled.length} ingredient{filled.length !== 1 ? "s" : ""} · hover each
          row for detail
        </p>
        <div className="flex flex-wrap gap-3">
          <span className="stat-pill stat-pill-macro">
            {formatMacro(macros.calories, "")} cal total
          </span>
          <span className="stat-pill stat-pill-macro">
            P {formatMacro(macros.protein)}
          </span>
          <span className="stat-pill stat-pill-macro">
            C {formatMacro(macros.carbs)}
          </span>
          <span className="stat-pill stat-pill-macro">
            F {formatMacro(macros.fat)}
          </span>
          {servings > 1 && (
            <span className="stat-pill stat-pill-serving">
              {formatMacro(macros.calories / servings, "")} cal/serving
            </span>
          )}
        </div>
      </div>

      <ul className="space-y-2 border-t border-[var(--border)] pt-3">
        {filled.map((raw, i) => {
          const ing = getIngredientScaledMacros(raw);
          const amount = ing.amount?.trim() || "100g";
          return (
            <li
              key={`${ing.fdcId ?? ing.name}-${i}`}
              className="group relative flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] cursor-default"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{ing.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{amount}</p>
              </div>
              {(ing.calories ?? 0) > 0 && (
                <p className="text-xs text-[var(--nutrition)] shrink-0">
                  {Math.round(ing.calories ?? 0)} cal
                </p>
              )}

              <div
                className="pointer-events-none absolute left-0 right-0 top-full mt-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity"
                role="tooltip"
              >
                <div className="mx-2 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xl text-xs">
                  <p className="font-semibold mb-1 truncate">{ing.name}</p>
                  <p className="text-[var(--text-muted)] mb-2">For {amount}</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <span>Calories</span>
                    <span className="text-right font-medium">
                      {formatMacro(ing.calories ?? 0, "")}
                    </span>
                    <span>Protein</span>
                    <span className="text-right font-medium">
                      {formatMacro(ing.protein ?? 0)}
                    </span>
                    <span>Carbs</span>
                    <span className="text-right font-medium">
                      {formatMacro(ing.carbs ?? 0)}
                    </span>
                    <span>Fat</span>
                    <span className="text-right font-medium">
                      {formatMacro(ing.fat ?? 0)}
                    </span>
                  </div>
                  {ing.caloriesPer100g != null && (
                    <p className="text-[10px] text-[var(--text-muted)] mt-2 pt-2 border-t border-[var(--border)]">
                      USDA base: {ing.caloriesPer100g} cal / 100g
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[10px] text-[var(--text-muted)]">
        Hover an ingredient for macros at that amount
      </p>
    </div>
  );
}
