const express = require("express");
const { toPublicUser } = require("../utils/auth");
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

// POST /api/profile/:id - profile access
router.patch("/me", verifyToken, async (req, res) => {
  const { username, avatarUrl, bio, cookingExperience } = req.body;

  try {
    if (username) {
      const existing = await prisma.user.findUnique({
        where: { username },
      });

      if (existing && existing.id !== req.user.id) {
        return res
          .status(409)
          .json({ error: "Username taken by another user" });
      }
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        username: username ?? undefined,
        avatarUrl: avatarUrl ?? undefined,
        bio: bio ?? undefined,
        cookingExperience: cookingExperience ?? undefined,
      },
    });

    return res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to update profile" });
  }
});

// GET /api/recipes/:id - user posts, newest first
router.get("/:id", async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (Number.isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  try {
    const [user, recipes, total] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          avatarUrl: true,
          bio: true,
          cookingExperience: true,
          createdAt: true,
        },
      }),
      prisma.recipe.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, username: true, avatarUrl: true } },
        },
      }),
      prisma.recipe.count({ where: { userId } }),
    ]);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      user,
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

// GET /api/profile/:id/saved - get user's saved recipes
router.get("/:id/saved", verifyToken, async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (Number.isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  // only the owner can see their saved recipes
  if (req.user.id !== userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const saved = await prisma.savedRecipe.findMany({
      where: { userId },
      include: {
        recipe: {
          include: {
            user: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { savedAt: "desc" },
    });

    return res.json({ recipes: saved.map((s) => s.recipe) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch saved recipes" });
  }
});

// GET /api/profile/:id/liked - get user's liked recipes
router.get("/:id/liked", verifyToken, async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (Number.isNaN(userId)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  // only the owner can see their liked recipes
  if (req.user.id !== userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const liked = await prisma.recipeLike.findMany({
      where: { userId, type: "like" },
      include: {
        recipe: {
          include: {
            user: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ recipes: liked.map((l) => l.recipe) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch liked recipes" });
  }
});

module.exports = router;
