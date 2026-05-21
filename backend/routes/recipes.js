const express = require("express");
const router = express.Router();
const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

// Middleware: verify the user is logged in (Brandon's auth will attach req.user)
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  next();
}

// POST /api/recipes — create a recipe
router.post("/", requireAuth, async (req, res) => {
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
    return res.status(400).json({ error: "title, description, ingredients, and steps are required" });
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
        servingSize: serving_size ? parseInt(serving_size) : null,
        category: category ?? null,
        tags: tags ?? [],
        imageUrl: image_url ?? null,
      },
    });
    res.status(201).json(recipe);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create recipe" });
  }
});

// GET /api/recipes — paginated feed, newest first
router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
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

    res.json({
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
    res.status(500).json({ error: "Failed to fetch recipes" });
  }
});

// GET /api/recipes/:id — single recipe with author info
router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid recipe id" });

  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true, avatarUrl: true, bio: true } },
      },
    });

    if (!recipe) return res.status(404).json({ error: "Recipe not found" });
    res.json(recipe);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch recipe" });
  }
});

// DELETE /api/recipes/:id — owner only
router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid recipe id" });

  try {
    const recipe = await prisma.recipe.findUnique({ where: { id } });
    if (!recipe) return res.status(404).json({ error: "Recipe not found" });
    if (recipe.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });

    await prisma.recipe.delete({ where: { id } });
    res.json({ message: "Recipe deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete recipe" });
  }
});

module.exports = router;
