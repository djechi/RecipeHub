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

router.post("/:id/save", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    await prisma.savedRecipe.upsert({
      where: { userId_recipeId: { userId, recipeId } },
      update: {},
      create: { userId, recipeId },
    });

    return res.json({ message: "Recipe saved" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to save recipe" });
  }
});

router.delete("/:id/save", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    await prisma.savedRecipe.deleteMany({
      where: { userId, recipeId },
    });

    return res.json({ message: "Recipe unsaved" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to unsave recipe" });
  }
});

router.get("/:id/saved-status", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    const saved = await prisma.savedRecipe.findUnique({
      where: { userId_recipeId: { userId, recipeId } },
    });
    return res.json({ isSaved: Boolean(saved) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to check saved status" });
  }
});

module.exports = router;
