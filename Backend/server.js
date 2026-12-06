const express = require("express");
const env = require("./config/env");
const connectDB = require("./utils/db");
const postRouter = require("./router/postRouter");

const app = express();

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", env.corsOrigin);
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", environment: env.nodeEnv });
});

app.use("/api/posts", postRouter);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err, req, res, next) => {
  const status = err.name === "ValidationError" ? 400 : err.status || 500;
  res.status(status).json({
    message: err.message || "Internal server error",
  });
});

connectDB().then(() => {
  app.listen(env.port, () => {
    console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });
});
