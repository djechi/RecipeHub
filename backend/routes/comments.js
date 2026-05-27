const express = require("express");
const router = express.Router({ mergeParams: true });
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

const getRecipeId = (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid recipe id" });
    return null;
  }
  return id;
};

const recipeExists = async (recipeId) => {
  const recipe = await prisma.recipe.findUnique({
    where: { id: recipeId },
    select: { id: true },
  });
  return Boolean(recipe);
};

// POST /api/recipes/:id/comments
router.post("/", verifyToken, async (req, res) => {
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";

  if (!text) {
    return res.status(400).json({ error: "Comment text is required" });
  }

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const comment = await prisma.comment.create({
      data: {
        userId: req.user.id,
        recipeId,
        body: text,
      },
      include: {
        user: { select: { username: true } },
      },
    });

    return res.status(201).json({
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt,
      userId: comment.userId,
      username: comment.user.username,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to create comment" });
  }
});

// GET /api/recipes/:id/comments
router.get("/", async (req, res) => {
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const comments = await prisma.comment.findMany({
      where: { recipeId },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { username: true } },
      },
    });

    return res.json({
      comments: comments.map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt,
        userId: c.userId,
        username: c.user.username,
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch comments" });
  }
});

module.exports = router;
