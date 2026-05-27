const prisma = require("../lib/prisma");

async function requireAdmin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, active: true },
    });

    if (!user || !user.active || user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    req.user.role = user.role;
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to verify admin access" });
  }
}

module.exports = requireAdmin;
