const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const MAX_BYTES = 5 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MIME_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

// POST /api/upload/image — body: { image: "data:image/jpeg;base64,..." }
router.post("/image", verifyToken, (req, res) => {
  const raw = req.body?.image;
  if (!raw || typeof raw !== "string") {
    return res.status(400).json({ error: "Image data required" });
  }

  const match = raw.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: "Invalid image format" });
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_EXT[mime];
  if (!ext) {
    return res.status(400).json({ error: "Unsupported image type" });
  }

  let buffer;
  try {
    buffer = Buffer.from(match[2], "base64");
  } catch {
    return res.status(400).json({ error: "Invalid base64 data" });
  }

  if (buffer.length > MAX_BYTES) {
    return res.status(400).json({ error: "Image must be under 5 MB" });
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  try {
    fs.writeFileSync(filepath, buffer);
    const url = `${req.protocol}://${req.get("host")}/uploads/${filename}`;
    return res.status(201).json({ url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to save image" });
  }
});

module.exports = router;
