const SPOON_BASE = "https://api.spoonacular.com";

function getApiKey() {
  return process.env.SPOONACULAR_API_KEY;
}

function stripHtml(html) {
  if (!html) return "";
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findNutrient(nutrients, name) {
  const n = nutrients.find((x) => x.name === name);
  return typeof n?.amount === "number" ? Math.round(n.amount * 10) / 10 : 0;
}

async function findRecipesByIngredients(ingredientNames, number = 12) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { recipes: [], error: "Spoonacular API key not configured" };
  }

  const ingredients = ingredientNames
    .map((n) => n.trim())
    .filter(Boolean)
    .join(",");

  if (!ingredients) {
    return { recipes: [] };
  }

  const url = new URL(`${SPOON_BASE}/recipes/findByIngredients`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("ingredients", ingredients);
  url.searchParams.set("number", String(number));
  url.searchParams.set("ranking", "1");
  url.searchParams.set("ignorePantry", "true");

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spoonacular request failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  const recipes = (Array.isArray(data) ? data : []).map((r) => ({
    id: r.id,
    title: r.title,
    imageUrl: r.image,
    usedIngredientCount: r.usedIngredientCount,
    missedIngredientCount: r.missedIngredientCount,
    likes: r.likes,
    source: "spoonacular",
  }));

  return { recipes };
}

async function getRecipeInformation(recipeId) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: "Spoonacular API key not configured" };
  }

  const url = new URL(`${SPOON_BASE}/recipes/${recipeId}/information`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("includeNutrition", "true");

  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) return { recipe: null };
    const text = await res.text();
    throw new Error(`Spoonacular recipe fetch failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  const nutrients = data.nutrition?.nutrients ?? [];

  const ingredients = (data.extendedIngredients ?? []).map((ing) => ({
    name: ing.name,
    amount: ing.original ?? `${ing.amount ?? ""} ${ing.unit ?? ""}`.trim(),
  }));

  const steps = [];
  for (const block of data.analyzedInstructions ?? []) {
    for (const step of block.steps ?? []) {
      if (step.step) steps.push(step.step);
    }
  }
  if (steps.length === 0 && data.instructions) {
    const plain = stripHtml(data.instructions);
    if (plain) steps.push(plain);
  }

  const servings = data.servings ?? 1;
  const pricePerServing = data.pricePerServing ? data.pricePerServing / 100 : 0;

  return {
    recipe: {
      id: data.id,
      source: "spoonacular",
      title: data.title,
      description: stripHtml(data.summary) || `Imported from Spoonacular (recipe #${data.id}).`,
      imageUrl: data.image ?? null,
      ingredients,
      steps,
      cookTime: data.readyInMinutes ? String(data.readyInMinutes) : null,
      servingSize: servings,
      category: data.cuisines?.[0] ?? data.dishTypes?.[0] ?? null,
      tags: [...(data.diets ?? []), ...(data.dishTypes ?? [])].slice(0, 8),
      nutrition: {
        calories: findNutrient(nutrients, "Calories"),
        protein: findNutrient(nutrients, "Protein"),
        carbs: findNutrient(nutrients, "Carbohydrates"),
        fat: findNutrient(nutrients, "Fat"),
        totalPrice: pricePerServing * servings,
        pricePerServing,
      },
      sourceUrl: data.sourceUrl ?? null,
      healthScore: data.healthScore ?? null,
      likes: data.aggregateLikes ?? 0,
    },
  };
}

function spoonacularTag(spoonId) {
  return `spoonacular:${spoonId}`;
}

function mapCategory(category, tags = []) {
  const text = [category, ...tags].join(" ").toLowerCase();
  if (text.includes("breakfast")) return "Breakfast";
  if (text.includes("lunch")) return "Lunch";
  if (text.includes("dessert") || text.includes("sweet")) return "Dessert";
  if (text.includes("snack") || text.includes("appetizer")) return "Snack";
  return "Dinner";
}

/** Map Spoonacular recipe payload to RecipeHub DB fields */
function toRecipeHubRecord(spoonRecipe) {
  const n = spoonRecipe.nutrition ?? {};

  const items = (spoonRecipe.ingredients ?? []).map((ing) => ({
    name: ing.name,
    amount: ing.amount || undefined,
  }));

  let steps = spoonRecipe.steps ?? [];
  if (steps.length === 0) {
    steps = [
      spoonRecipe.sourceUrl
        ? `See original recipe: ${spoonRecipe.sourceUrl}`
        : "Instructions were not provided by Spoonacular for this recipe.",
    ];
  }

  const importTag = spoonacularTag(spoonRecipe.id);
  const userTags = (spoonRecipe.tags ?? []).filter((t) => t !== importTag);

  return {
    title: spoonRecipe.title,
    description: spoonRecipe.description || `Shared from Spoonacular · recipe #${spoonRecipe.id}`,
    ingredients: {
      items,
      totals: {
        calories: (n.calories ?? 0) * (spoonRecipe.servingSize ?? 1),
        protein: (n.protein ?? 0) * (spoonRecipe.servingSize ?? 1),
        carbs: (n.carbs ?? 0) * (spoonRecipe.servingSize ?? 1),
        fat: (n.fat ?? 0) * (spoonRecipe.servingSize ?? 1),
        totalPrice: n.totalPrice ?? 0,
      },
    },
    steps,
    cookTime: spoonRecipe.cookTime ?? null,
    servingSize: spoonRecipe.servingSize ?? null,
    category: mapCategory(spoonRecipe.category, spoonRecipe.tags),
    tags: [...userTags, "Imported", importTag],
    imageUrl: spoonRecipe.imageUrl ?? null,
  };
}

module.exports = {
  findRecipesByIngredients,
  getRecipeInformation,
  spoonacularTag,
  toRecipeHubRecord,
};
