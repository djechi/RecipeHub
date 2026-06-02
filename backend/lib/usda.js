const USDA_BASE = "https://api.nal.usda.gov/fdc/v1";

const NUTRIENT_IDS = {
  calories: 1008,
  protein: 1003,
  carbs: 1005,
  fat: 1004,
};

function getApiKey() {
  return process.env.USDA_API_KEY;
}

function extractMacros(food) {
  const nutrients = food.foodNutrients ?? [];
  const find = (id) => {
    const n = nutrients.find(
      (x) => x.nutrientId === id || x.nutrient?.id === id,
    );
    const val = n?.value ?? n?.amount;
    return typeof val === "number" ? Math.round(val * 10) / 10 : 0;
  };

  return {
    calories: find(NUTRIENT_IDS.calories),
    protein: find(NUTRIENT_IDS.protein),
    carbs: find(NUTRIENT_IDS.carbs),
    fat: find(NUTRIENT_IDS.fat),
  };
}

function toIngredient(food) {
  const macros = extractMacros(food);
  return {
    id: `usda-${food.fdcId}`,
    name: food.description ?? food.lowercaseDescription ?? "Unknown",
    category: food.foodCategory ?? "USDA",
    source: "usda",
    fdcId: food.fdcId,
    defaultPrice: 0,
    per100g: true,
    ...macros,
  };
}

async function searchIngredients(query, pageSize = 15) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ingredients: [], error: "USDA API key not configured" };
  }

  const url = new URL(`${USDA_BASE}/foods/search`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.set("dataType", "Foundation,SR Legacy");

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`USDA search failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  const ingredients = (data.foods ?? []).map(toIngredient);
  return { ingredients };
}

async function getIngredientNutrition(fdcId) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: "USDA API key not configured" };
  }

  const url = `${USDA_BASE}/food/${fdcId}?api_key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`USDA food lookup failed: ${res.status}`);
  }

  const food = await res.json();
  const ingredient = toIngredient(food);
  ingredient.amount = "100g";
  return { ingredient };
}

async function lookupNutritionByName(query) {
  const { ingredients } = await searchIngredients(query, 5);
  if (ingredients.length === 0) {
    return { ingredient: null };
  }
  return getIngredientNutrition(ingredients[0].fdcId);
}

module.exports = {
  searchIngredients,
  getIngredientNutrition,
  lookupNutritionByName,
};
