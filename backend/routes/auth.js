const express = require("express");
const bcrypt = require("bcrypt");

const prisma = require("../lib/prisma");
const verifyToken = require("../middleware/verifyToken");
const { signToken, toPublicUser } = require("../utils/auth");

const router = express.Router();
const SALT_ROUNDS = 10;

const passport = require("passport");
const GoogleStrategy= require("passport-google-oauth20").Strategy;

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:8080/api/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await prisma.user.findUnique({
          where: { googleId: profile.id },
        });

        if (!user) {
          user = await prisma.user.findUnique({
            where: { email: profile.emails[0].value },
          });

          if (user) {
            user = await prisma.user.update({
              where: { id: user.id },
              data: { googleId: profile.id },
            });
          } else {
            user = await prisma.user.create({
              data: {
                email: profile.emails[0].value,
                username: profile.displayName.replace(/\s+/g, "").toLowerCase() + Math.floor(Math.random() * 10000),
                googleId: profile.id,
                avatarUrl: profile.photos?.[0]?.value ?? null,
              },
            });
          }
        }

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

router.post("/register", async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email, and password are required" });
  }

  try {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      return res
        .status(409)
        .json({ error: "A user with that username or email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
      },
    });

    const token = signToken(user.id);

    return res.status(201).json({
      token,
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ error: "Failed to register user" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (!user.active) {
      return res.status(403).json({ error: "Account has been banned" });
    }

    const token = signToken(user.id);

    return res.status(200).json({
      token,
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Failed to log in" });
  }
});

router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error("Current user error:", error);
    return res.status(500).json({ error: "Failed to fetch current user" });
  }
});

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "http://localhost:3000/login?error=google_failed",
  }),
  (req,res) => {
    const token = signToken(req.user.id);
    const user = JSON.stringify({
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
    });
    res.redirect(
      `http://localhost:3000/auth/callback?token=${token}&user=${encodeURIComponent(user)}`
    );
  }
);
module.exports = router;
