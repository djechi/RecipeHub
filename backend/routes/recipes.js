const express = require("express");

const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

function normalizeIngredientNames(ingredients) {
  if (!Array.isArray(ingredients)) return [];
  return ingredients.map((item) => {
    if (typeof item === "string") return item.trim().toLowerCase();
    if (item && typeof item === "object" && item.name) {
      return String(item.name).trim().toLowerCase();
    }
    return String(item).trim().toLowerCase();
  }).filter(Boolean);
}

function recipeMatchesPantry(recipeIngredients, pantryNames) {
  if (!recipeIngredients.length || !pantryNames.length) return false;
  return recipeIngredients.every((ri) =>
    pantryNames.some((p) => ri.includes(p) || p.includes(ri)),
  );
}

// GET /api/recipes/match?ingredients=chicken,rice
router.get("/match", async (req, res) => {
  const pantryNames = (req.query.ingredients || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (pantryNames.length === 0) {
    return res.json({ recipes: [] });
  }

  try {
    const recipes = await prisma.recipe.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        description: true,
        ingredients: true,
        servingSize: true,
        cookTime: true,
        imageUrl: true,
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    const matched = recipes
      .map((recipe) => {
        const names = normalizeIngredientNames(recipe.ingredients);
        const canMake = recipeMatchesPantry(names, pantryNames);
        const matchedCount = names.filter((n) =>
          pantryNames.some((p) => n.includes(p) || p.includes(n)),
        ).length;
        const score =
          names.length > 0 ? Math.round((matchedCount / names.length) * 100) : 0;
        return { ...recipe, canMake, matchScore: score };
      })
      .filter((r) => r.matchScore > 0)
      .sort((a, b) => {
        if (a.canMake !== b.canMake) return a.canMake ? -1 : 1;
        return b.matchScore - a.matchScore;
      });

    return res.json({ recipes: matched });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to match recipes" });
  }
});

// POST /api/recipes - create a recipe
router.post("/", verifyToken, async (req, res) => {
  const {
    title,
    description,
    ingredients,
    steps,
    cook_time,
    serving_size,
    category,
    tags,
    image_url,
  } = req.body;

  if (!title || !description || !ingredients || !steps) {
    return res
      .status(400)
      .json({ error: "title, description, ingredients, and steps are required" });
  }

  try {
    const recipe = await prisma.recipe.create({
      data: {
        userId: req.user.id,
        title,
        description,
        ingredients,
        steps,
        cookTime: cook_time ?? null,
        servingSize: serving_size ? parseInt(serving_size, 10) : null,
        category: category ?? null,
        tags: tags ?? [],
        imageUrl: image_url ?? null,
      },
    });

    return res.status(201).json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to create recipe" });
  }
});

// GET /api/recipes - paginated feed, newest first
router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  try {
    const [recipes, total] = await Promise.all([
      prisma.recipe.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, username: true, avatarUrl: true } },
          _count: {
            select: {
              comments: true,
              recipeLikes: { where: { type: "like" } },
            },
          },
        },
      }),
      prisma.recipe.count(),
    ]);

    const enriched = recipes.map(({ _count, ...r }) => ({
      ...r,
      likeCount: _count?.recipeLikes ?? 0,
      commentCount: _count?.comments ?? 0,
    }));

    return res.json({
      recipes: enriched,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch recipes" });
  }
});

// GET /api/recipes/:id - single recipe with author info
router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Invalid recipe id" });
  }

  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true, avatarUrl: true, bio: true } },
      },
    });

    if (!recipe) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    return res.json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch recipe" });
  }
});

// PUT /api/recipes/:id - owner only
router.put("/:id", verifyToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid recipe id" });

  try {
    const recipe = await prisma.recipe.findUnique({ where: { id } });
    if (!recipe) return res.status(404).json({ error: "Recipe not found" });
    if (recipe.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });

    const { title, description, ingredients, steps, cook_time, serving_size, category, tags, image_url } = req.body;

    const updated = await prisma.recipe.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(ingredients !== undefined && { ingredients }),
        ...(steps !== undefined && { steps }),
        ...(cook_time !== undefined && { cookTime: cook_time }),
        ...(serving_size !== undefined && { servingSize: parseInt(serving_size, 10) }),
        ...(category !== undefined && { category }),
        ...(tags !== undefined && { tags }),
        ...(image_url !== undefined && { imageUrl: image_url }),
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to update recipe" });
  }
});
// DELETE /api/recipes/:id - owner only
router.delete("/:id", verifyToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Invalid recipe id" });
  }

  try {
    const recipe = await prisma.recipe.findUnique({ where: { id } });

    if (!recipe) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    if (recipe.userId !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.recipe.delete({ where: { id } });

    return res.json({ message: "Recipe deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete recipe" });
  }
});

module.exports = router;
