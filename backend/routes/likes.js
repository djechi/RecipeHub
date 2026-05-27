const express = require("express");
const router = express.Router({ mergeParams: true });
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");
const { optionalVerifyToken } = require("../middleware/verifyToken");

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

const toggleLike = (type) => async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const existing = await prisma.recipeLike.findUnique({
      where: { userId_recipeId: { userId, recipeId } },
    });

    if (existing?.type === type) {
      await prisma.recipeLike.delete({
        where: { userId_recipeId: { userId, recipeId } },
      });
      return res.json({ message: `${type} removed` });
    }

    await prisma.recipeLike.upsert({
      where: { userId_recipeId: { userId, recipeId } },
      update: { type },
      create: { userId, recipeId, type },
    });

    return res.json({ message: `Recipe ${type}d` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: `Failed to ${type} recipe` });
  }
};

router.post("/:id/like", verifyToken, toggleLike("like"));
router.post("/:id/dislike", verifyToken, toggleLike("dislike"));

router.get("/:id/likes", optionalVerifyToken, async (req, res) => {
  const recipeId = getRecipeId(req, res);
  if (recipeId === null) return;

  try {
    if (!(await recipeExists(recipeId))) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const userId = req.user?.id;

    const [likeCount, dislikeCount, userLike] = await Promise.all([
      prisma.recipeLike.count({ where: { recipeId, type: "like" } }),
      prisma.recipeLike.count({ where: { recipeId, type: "dislike" } }),
      userId
        ? prisma.recipeLike.findUnique({
            where: { userId_recipeId: { userId, recipeId } },
          })
        : Promise.resolve(null),
    ]);

    return res.json({
      likeCount,
      dislikeCount,
      userHasLiked: userLike?.type === "like",
      userHasDisliked: userLike?.type === "dislike",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch likes" });
  }
});

module.exports = router;