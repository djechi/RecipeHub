const express = require("express");
const cors = require("cors");
const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());

// Placeholder: Brandon's auth middleware will populate req.user from the session/JWT
// app.use(require("./middleware/auth"));

app.get("/api/home", (req, res) => {
  res.json({ message: "Hello World!" });
});

app.use("/api/recipes", require("./routes/recipes"));

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
