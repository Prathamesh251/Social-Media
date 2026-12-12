import http from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import env from "./config/env.js";
import logger from "./config/logger.js";
import { initSocket } from "./config/socket.js";
import authRouter from "./router/authRouter.js";
import healthRouter from "./router/healthRouter.js";
import postRouter from "./router/postRouter.js";
import userRouter from "./router/userRouter.js";
import uploadRouter from "./router/uploadRouter.js";
import notificationRouter from "./router/notificationRouter.js";
import messageRouter from "./router/messageRouter.js";
import communityRouter from "./router/communityRouter.js";
import reportRouter from "./router/reportRouter.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import { connectRedis } from "./config/redis.js";
import { apiLimiter, authLimiter } from "./middleware/ratelimiter.js";

const app = express();

app.use((req, res, next) => {
  const origin =
    env.corsOrigin === "*" ? req.headers.origin || "*" : env.corsOrigin;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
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
app.use(cookieParser());
app.use(pinoHttp({ logger }));

app.use("/api", apiLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

app.use("/api/auth", authRouter);
app.use("/api/health", healthRouter);
app.use("/api/posts", postRouter);
app.use("/api/users", userRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/conversations", messageRouter);
app.use("/api/communities", communityRouter);
app.use("/api/reports", reportRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  connectRedis();
});
