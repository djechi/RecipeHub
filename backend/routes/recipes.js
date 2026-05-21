const express = require("express");

const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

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
        },
      }),
      prisma.recipe.count(),
    ]);

    return res.json({
      recipes,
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
