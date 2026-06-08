export type IngredientItem = {
  name: string;
  amount?: string;
  fdcId?: number;
  /** Macros per 100g from USDA */
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  /** Scaled to `amount` */
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  per100g?: boolean;
  price?: number;
  note?: string;
};

export type RecipeMacros = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  totalPrice: number;
};

export type IngredientsPayload = {
  items: IngredientItem[];
  totals: RecipeMacros | null;
};

function num(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : undefined;
}

function parseItem(item: unknown): IngredientItem | null {
  if (typeof item === "string") {
    const name = item.trim();
    return name ? { name } : null;
  }
  if (item && typeof item === "object" && "name" in item) {
    const o = item as Record<string, unknown>;
    const name = String(o.name ?? "").trim();
    if (!name) return null;
    return {
      name,
      amount: o.amount != null ? String(o.amount) : undefined,
      fdcId: num(o.fdcId),
      caloriesPer100g: num(o.caloriesPer100g),
      proteinPer100g: num(o.proteinPer100g),
      carbsPer100g: num(o.carbsPer100g),
      fatPer100g: num(o.fatPer100g),
      price: num(o.price),
      calories: num(o.calories),
      protein: num(o.protein),
      carbs: num(o.carbs),
      fat: num(o.fat),
      per100g: o.per100g === true,
    };
  }
  return null;
}

/** Parse ingredients from DB — supports plain array or { items, totals } wrapper */
export function parseIngredientsPayload(raw: unknown): IngredientsPayload {
  if (Array.isArray(raw)) {
    const items = raw
      .map(parseItem)
      .filter((i): i is IngredientItem => i !== null);
    return { items, totals: null };
  }

  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.items)) {
      const items = o.items
        .map(parseItem)
        .filter((i): i is IngredientItem => i !== null);
      const t = o.totals as Record<string, unknown> | undefined;
      if (t) {
        return {
          items,
          totals: {
            calories: num(t.calories) ?? 0,
            protein: num(t.protein) ?? 0,
            carbs: num(t.carbs) ?? 0,
            fat: num(t.fat) ?? 0,
            totalPrice: num(t.totalPrice) ?? 0,
          },
        };
      }
      return { items, totals: null };
    }
  }

  return { items: [], totals: null };
}

export function normalizeIngredients(raw: unknown): IngredientItem[] {
  return parseIngredientsPayload(raw).items;
}

/** Parse amount strings like "200g", "1.5 kg", "2 cups" into grams (approximate for volume). */
export function parseAmountToGrams(amount: string | undefined): number {
  const s = (amount ?? "").trim().toLowerCase();
  if (!s) return 100;

  const gMatch = s.match(/^(\d+(?:\.\d+)?)\s*g(?:rams?)?$/);
  if (gMatch) return parseFloat(gMatch[1]);

  const kgMatch = s.match(/^(\d+(?:\.\d+)?)\s*kg$/);
  if (kgMatch) return parseFloat(kgMatch[1]) * 1000;

  const ozMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:oz|ounce?s?)$/);
  if (ozMatch) return parseFloat(ozMatch[1]) * 28.35;

  const lbMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:lb|lbs|pounds?)$/);
  if (lbMatch) return parseFloat(lbMatch[1]) * 453.592;

  const cupMatch = s.match(/^(\d+(?:\.\d+)?)\s*cups?$/);
  if (cupMatch) return parseFloat(cupMatch[1]) * 240;

  const tbspMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:tbsp|tablespoons?)$/);
  if (tbspMatch) return parseFloat(tbspMatch[1]) * 15;

  const tspMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:tsp|teaspoons?)$/);
  if (tspMatch) return parseFloat(tspMatch[1]) * 5;

  const numOnly = s.match(/^(\d+(?:\.\d+)?)$/);
  if (numOnly) return parseFloat(numOnly[1]);

  return 100;
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

/** Scale USDA per-100g macros to a gram amount. */
export function scaleMacrosFrom100g(
  per100g: { calories: number; protein: number; carbs: number; fat: number },
  grams: number,
) {
  const factor = grams / 100;
  return {
    calories: round1(per100g.calories * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
  };
}

/** Apply amount to ingredient; returns updated item with scaled macros. */
export function applyAmountToIngredient(ing: IngredientItem): IngredientItem {
  const base = {
    calories: ing.caloriesPer100g ?? (ing.per100g ? ing.calories : 0) ?? 0,
    protein: ing.proteinPer100g ?? (ing.per100g ? ing.protein : 0) ?? 0,
    carbs: ing.carbsPer100g ?? (ing.per100g ? ing.carbs : 0) ?? 0,
    fat: ing.fatPer100g ?? (ing.per100g ? ing.fat : 0) ?? 0,
  };

  if (!base.calories && !base.protein) {
    return ing;
  }

  const grams = parseAmountToGrams(ing.amount);
  const scaled = scaleMacrosFrom100g(base, grams);

  return {
    ...ing,
    caloriesPer100g: ing.caloriesPer100g ?? base.calories,
    proteinPer100g: ing.proteinPer100g ?? base.protein,
    carbsPer100g: ing.carbsPer100g ?? base.carbs,
    fatPer100g: ing.fatPer100g ?? base.fat,
    ...scaled,
    per100g: true,
  };
}

export function getIngredientScaledMacros(ing: IngredientItem) {
  if (ing.caloriesPer100g != null || ing.proteinPer100g != null) {
    return applyAmountToIngredient(ing);
  }
  return ing;
}

export function computeRecipeMacros(
  ingredients: IngredientItem[],
  storedTotals?: RecipeMacros | null,
): RecipeMacros {
  if (
    storedTotals &&
    (storedTotals.calories > 0 ||
      storedTotals.protein > 0 ||
      storedTotals.totalPrice > 0)
  ) {
    return storedTotals;
  }

  return ingredients.reduce(
    (acc, raw) => {
      const ing = getIngredientScaledMacros(raw);
      return {
        calories: acc.calories + (ing.calories ?? 0),
        protein: acc.protein + (ing.protein ?? 0),
        carbs: acc.carbs + (ing.carbs ?? 0),
        fat: acc.fat + (ing.fat ?? 0),
        totalPrice: acc.totalPrice + (ing.price ?? 0),
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0, totalPrice: 0 },
  );
}

export function getRecipeMacros(raw: unknown): RecipeMacros {
  const { items, totals } = parseIngredientsPayload(raw);
  return computeRecipeMacros(items, totals);
}

export function ingredientKey(name: string): string {
  return name.trim().toLowerCase();
}

function significantWords(text: string): string[] {
  return ingredientKey(text)
    .split(/[\s,;/]+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ""))
    .filter((w) => w.length > 2);
}

export function ingredientsMatch(pantryName: string, recipeName: string): boolean {
  const p = ingredientKey(pantryName);
  const r = ingredientKey(recipeName);
  if (!p || !r) return false;
  if (r.includes(p) || p.includes(r)) return true;

  const pWords = significantWords(pantryName);
  const rWords = significantWords(recipeName);
  return pWords.some((pw) =>
    rWords.some((rw) => pw === rw || pw.includes(rw) || rw.includes(pw)),
  );
}

/** Build ?ingredients=a&ingredients=b without splitting names on commas. */
export function buildIngredientSearchParams(names: string[]): string {
  const params = new URLSearchParams();
  for (const name of names) {
    if (name.trim()) params.append("ingredients", name.trim());
  }
  return params.toString();
}

export function recipeMatchesPantry(
  recipeIngredients: IngredientItem[],
  pantryNames: string[],
): boolean {
  if (recipeIngredients.length === 0 || pantryNames.length === 0) return false;
  return recipeIngredients.every((ing) =>
    pantryNames.some((p) => ingredientsMatch(p, ing.name)),
  );
}

export function matchScore(
  recipeIngredients: IngredientItem[],
  pantryNames: string[],
): number {
  if (recipeIngredients.length === 0) return 0;
  const matched = recipeIngredients.filter((ing) =>
    pantryNames.some((p) => ingredientsMatch(p, ing.name)),
  );
  return Math.round((matched.length / recipeIngredients.length) * 100);
}

export function formatPrice(n: number): string {
  if (n <= 0) return "—";
  return `$${n.toFixed(2)}`;
}

export function formatMacro(n: number, unit = "g"): string {
  if (n <= 0) return "—";
  return `${Math.round(n)}${unit}`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

/** Build payload for API — includes totals when manually entered per-ingredient */
export function buildIngredientsPayload(
  items: IngredientItem[],
  explicitTotals?: RecipeMacros | null,
): IngredientItem[] | { items: IngredientItem[]; totals: RecipeMacros } {
  const cleaned = items
    .filter((i) => i.name.trim())
    .map((ing) => {
      const scaled = applyAmountToIngredient(ing);
      return {
        name: scaled.name.trim(),
        amount: scaled.amount?.trim() || undefined,
        fdcId: scaled.fdcId,
        caloriesPer100g: scaled.caloriesPer100g,
        proteinPer100g: scaled.proteinPer100g,
        carbsPer100g: scaled.carbsPer100g,
        fatPer100g: scaled.fatPer100g,
        calories: scaled.calories,
        protein: scaled.protein,
        carbs: scaled.carbs,
        fat: scaled.fat,
        per100g: true,
      };
    });

  const summed = computeRecipeMacros(cleaned);
  const totals = explicitTotals ?? summed;

  if (
    totals.calories > 0 ||
    totals.protein > 0 ||
    totals.totalPrice > 0
  ) {
    return { items: cleaned, totals };
  }

  return cleaned;
}
