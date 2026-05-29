const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const authRoutes = require("./routes/auth");

dotenv.config();

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());

const passport = require("passport");
app.use(passport.initialize());

app.use("/api/auth", authRoutes);

app.get("/api/home", (req, res) => {
  res.json({ message: "Hello World!" });
});

app.use("/api/recipes", require("./routes/recipes"));
app.use("/api/recipes", require("./routes/likes"));
app.use("/api/recipes", require("./routes/saved"));
app.use("/api/recipes/:id/comments", require("./routes/comments"));
app.use("/api/comments", require("./routes/commentActions"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/admin", require("./routes/admin"));

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
