const express = require("express");
const prisma = require("../lib/prisma");
const usda = require("../lib/usda");
const spoonacular = require("../lib/spoonacular");
const aiNutrition = require("../lib/aiNutrition");
const verifyToken = require("../middleware/verifyToken");
const { optionalVerifyToken } = require("../middleware/verifyToken");

const router = express.Router();

async function findSavedRecipe(userId, spoonId) {
  return prisma.recipe.findFirst({
    where: {
      userId,
      tags: { has: spoonacular.spoonacularTag(spoonId) },
    },
    select: { id: true },
  });
}

// GET /api/food/ingredients/search?q=chicken
router.get("/ingredients/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) {
    return res.json({ ingredients: [] });
  }

  try {
    const result = await usda.searchIngredients(q);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to search ingredients" });
  }
});

// GET /api/food/ingredients/:fdcId/nutrition
router.get("/ingredients/:fdcId/nutrition", async (req, res) => {
  const fdcId = parseInt(req.params.fdcId, 10);
  if (Number.isNaN(fdcId)) {
    return res.status(400).json({ error: "Invalid food id" });
  }

  try {
    const result = await usda.getIngredientNutrition(fdcId);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to fetch nutrition" });
  }
});

// GET /api/food/nutrition/lookup?q=2 cups rice
router.get("/nutrition/lookup", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (!q) {
    return res.status(400).json({ error: "Query required" });
  }

  try {
    const result = await usda.lookupNutritionByName(q);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to lookup nutrition" });
  }
});

// GET /api/food/nutrition/ai-estimate?q=2 cups diced chicken
router.get("/nutrition/ai-estimate", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (!q) {
    return res.status(400).json({ error: "Query required" });
  }

  try {
    const result = await aiNutrition.estimateNutrition(q);
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to estimate nutrition with AI" });
  }
});

// POST /api/food/ai/estimate-all — batch ingredient estimates
router.post("/ai/estimate-all", async (req, res) => {
  const lines = req.body?.ingredients;
  if (!Array.isArray(lines) || lines.length === 0) {
    return res.status(400).json({ error: "ingredients array required" });
  }

  try {
    const result = await aiNutrition.estimateAllIngredients(
      lines.map(String).filter((s) => s.trim()),
    );
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to estimate ingredients with AI" });
  }
});

// POST /api/food/ai/analyze-recipe — full recipe cost + macro analysis
router.post("/ai/analyze-recipe", async (req, res) => {
  const { title, ingredients, servingSize, category } = req.body ?? {};

  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ error: "ingredients array required" });
  }

  try {
    const result = await aiNutrition.analyzeRecipe({
      title: String(title ?? ""),
      ingredients,
      servingSize: parseInt(servingSize, 10) || 1,
      category: String(category ?? ""),
    });
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to analyze recipe with AI" });
  }
});

// GET /api/food/ai/status — whether Gemini is configured
router.get("/ai/status", (req, res) => {
  return res.json({ enabled: aiNutrition.isConfigured() });
});

// POST /api/food/ai/suggest-copy — draft description + tags
router.post("/ai/suggest-copy", async (req, res) => {
  const { title, ingredients, category } = req.body ?? {};

  try {
    const result = await aiNutrition.suggestRecipeCopy({
      title: String(title ?? ""),
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      category: String(category ?? ""),
    });
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to suggest recipe copy with AI" });
  }
});

// POST /api/food/ai/meal-ideas — quick dish ideas from pantry ingredients
router.post("/ai/meal-ideas", async (req, res) => {
  const names = Array.isArray(req.body?.ingredients)
    ? req.body.ingredients.map(String).filter((s) => s.trim())
    : [];

  if (names.length < 2) {
    return res.status(400).json({ error: "Provide at least 2 ingredients" });
  }

  try {
    const result = await aiNutrition.suggestMealIdeas(names);
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to suggest meal ideas with AI" });
  }
});

// POST /api/food/ai/cooking-tips — practical tips + swaps for a recipe
router.post("/ai/cooking-tips", async (req, res) => {
  const { title, ingredients, steps } = req.body ?? {};

  try {
    const result = await aiNutrition.getCookingTips({
      title: String(title ?? ""),
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      steps: Array.isArray(steps) ? steps : [],
    });
    if (result.error) {
      return res.status(503).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to fetch cooking tips with AI" });
  }
});

// GET /api/food/recipes/spoonacular/:id — full recipe for in-app display
router.get("/recipes/spoonacular/:id", optionalVerifyToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Invalid recipe id" });
  }

  try {
    const result = await spoonacular.getRecipeInformation(id);
    if (!result.recipe) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    let savedRecipeId = null;
    if (req.user?.id) {
      const existing = await findSavedRecipe(req.user.id, id);
      savedRecipeId = existing?.id ?? null;
    }

    return res.json({ recipe: result.recipe, savedRecipeId });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to fetch Spoonacular recipe" });
  }
});

// POST /api/food/recipes/spoonacular/:id/save — import to RecipeHub community
router.post("/recipes/spoonacular/:id/save", verifyToken, async (req, res) => {
  const spoonId = parseInt(req.params.id, 10);
  if (Number.isNaN(spoonId)) {
    return res.status(400).json({ error: "Invalid recipe id" });
  }

  try {
    const existing = await findSavedRecipe(req.user.id, spoonId);
    if (existing) {
      return res.json({
        recipe: existing,
        alreadySaved: true,
        message: "You already saved this recipe to RecipeHub",
      });
    }

    const result = await spoonacular.getRecipeInformation(spoonId);
    if (!result.recipe) {
      return res.status(404).json({ error: "Recipe not found on Spoonacular" });
    }

    const data = spoonacular.toRecipeHubRecord(result.recipe);

    const recipe = await prisma.recipe.create({
      data: {
        userId: req.user.id,
        title: data.title,
        description: data.description,
        ingredients: data.ingredients,
        steps: data.steps,
        cookTime: data.cookTime,
        servingSize: data.servingSize,
        category: data.category,
        tags: data.tags,
        imageUrl: data.imageUrl,
      },
    });

    return res.status(201).json({
      recipe: { id: recipe.id, title: recipe.title },
      alreadySaved: false,
      message: "Recipe saved to RecipeHub",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to save recipe to RecipeHub" });
  }
});

// GET /api/food/recipes/by-ingredients?ingredients=chicken,rice
router.get("/recipes/by-ingredients", async (req, res) => {
  const raw = String(req.query.ingredients ?? "").trim();
  if (!raw) {
    return res.json({ recipes: [] });
  }

  const names = raw.split(",").map((s) => s.trim()).filter(Boolean);
  if (names.length === 0) {
    return res.json({ recipes: [] });
  }

  try {
    const result = await spoonacular.findRecipesByIngredients(names);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Failed to find recipes" });
  }
});

module.exports = router;
