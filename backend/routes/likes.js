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

const toggleLike = (type) => async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (!recipeId) return;

  try {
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

router.post("/like", verifyToken, toggleLike("like"));
router.post("/dislike", verifyToken, toggleLike("dislike"));

router.get("/likes", verifyToken, async (req, res) => {
  const userId = req.user.id;
  const recipeId = getRecipeId(req, res);
  if (!recipeId) return;

  try {
    const [likeCount, dislikeCount, userLike] = await Promise.all([
      prisma.recipeLike.count({ where: { recipeId, type: "like" } }),
      prisma.recipeLike.count({ where: { recipeId, type: "dislike" } }),
      prisma.recipeLike.findUnique({
        where: { userId_recipeId: { userId, recipeId } },
      }),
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