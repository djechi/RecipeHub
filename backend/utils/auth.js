const jwt = require("jsonwebtoken");

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    cookingExperience: user.cookingExperience,
    role: user.role ?? "user",
    active: user.active ?? true,
    createdAt: user.createdAt,
  };
}

module.exports = {
  signToken,
  toPublicUser,
};
