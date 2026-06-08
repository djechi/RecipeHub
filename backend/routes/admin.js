const express = require("express");
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();

router.use(verifyToken, requireAdmin);

// GET /api/admin/stats
router.get("/stats", async (_req, res) => {
  try {
    const [totalUsers, totalRecipes, totalComments, likeGroups] =
      await Promise.all([
        prisma.user.count(),
        prisma.recipe.count(),
        prisma.comment.count(),
        prisma.recipeLike.groupBy({
          by: ["recipeId"],
          where: { type: "like" },
          _count: { recipeId: true },
          orderBy: { _count: { recipeId: "desc" } },
          take: 1,
        }),
      ]);

    let mostLikedRecipe = null;

    if (likeGroups.length > 0) {
      const top = likeGroups[0];
      const recipe = await prisma.recipe.findUnique({
        where: { id: top.recipeId },
        select: { id: true, title: true },
      });

      if (recipe) {
        mostLikedRecipe = {
          id: recipe.id,
          title: recipe.title,
          likeCount: top._count.recipeId,
        };
      }
    }

    return res.json({
      totalUsers,
      totalRecipes,
      totalComments,
      mostLikedRecipe,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch stats" });
  }
});

// GET /api/admin/users
router.get("/users", async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        active: true,
      },
    });

    return res.json({ users });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch users" });
  }
});

// GET /api/admin/recipes
router.get("/recipes", async (_req, res) => {
  try {
    const recipes = await prisma.recipe.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        user: { select: { username: true } },
      },
    });

    const recipeIds = recipes.map((r) => r.id);
    const likeCounts =
      recipeIds.length === 0
        ? []
        : await prisma.recipeLike.groupBy({
            by: ["recipeId"],
            where: { type: "like", recipeId: { in: recipeIds } },
            _count: { recipeId: true },
          });

    const countByRecipe = Object.fromEntries(
      likeCounts.map((row) => [row.recipeId, row._count.recipeId])
    );

    return res.json({
      recipes: recipes.map((r) => ({
        id: r.id,
        title: r.title,
        author: r.user.username,
        likeCount: countByRecipe[r.id] ?? 0,
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch recipes" });
  }
});

// GET /api/admin/comments
router.get("/comments", async (_req, res) => {
  try {
    const comments = await prisma.comment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        body: true,
        recipeId: true,
        user: { select: { username: true } },
        recipe: { select: { title: true } },
      },
    });

    return res.json({
      comments: comments.map((c) => ({
        id: c.id,
        body: c.body,
        author: c.user.username,
        recipeTitle: c.recipe.title,
        recipeId: c.recipeId,
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch comments" });
  }
});

// PATCH /api/admin/users/:id/ban
router.patch("/users/:id/ban", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  if (id === req.user.id) {
    return res.status(400).json({ error: "Cannot ban yourself" });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    await prisma.user.update({
      where: { id },
      data: { active: false },
    });

    return res.json({ message: "User banned" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to ban user" });
  }
});

// DELETE /api/admin/recipes/:id
router.delete("/recipes/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid recipe id" });
  }

  try {
    const recipe = await prisma.recipe.findUnique({ where: { id } });
    if (!recipe) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    await prisma.recipe.delete({ where: { id } });
    return res.json({ message: "Recipe deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete recipe" });
  }
});

// DELETE /api/admin/comments/:id
router.delete("/comments/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid comment id" });
  }

  try {
    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    await prisma.comment.delete({ where: { id } });
    return res.json({ message: "Comment deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete comment" });
  }
});

module.exports = router;
