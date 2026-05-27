const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");

// DELETE /api/comments/:id
router.delete("/:id", verifyToken, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid comment id" });
  }

  try {
    const [comment, requester] = await Promise.all([
      prisma.comment.findUnique({ where: { id } }),
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { role: true },
      }),
    ]);

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    if (comment.userId !== req.user.id && requester?.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.comment.delete({ where: { id } });

    return res.json({ message: "Comment deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete comment" });
  }
});

module.exports = router;
