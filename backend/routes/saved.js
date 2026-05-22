const express = require("express");
const router = express.Router({ mergeParams: true });
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

const getRecipeId = (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid recipe id" });
    return null;
  }
  return id;
};

router.post("/save", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (!recipeId) return;

  try {
    await prisma.savedRecipe.create({ data: { userId, recipeId } });
    return res.json({ message: "Recipe saved" });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).json({ error: "Recipe already saved" });
    }
    console.error(err);
    return res.status(500).json({ error: "Failed to save recipe" });
  }
});

router.delete("/save", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (!recipeId) return;

  try {
    await prisma.savedRecipe.delete({
      where: { userId_recipeId: { userId, recipeId } },
    });
    return res.json({ message: "Recipe unsaved" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to unsave recipe" });
  }
});

module.exports = router;