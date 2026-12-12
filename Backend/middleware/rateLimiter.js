import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import redis from "../config/redis.js";
import env from "../config/env.js";

function createStore(prefix) {
    return new RedisStore({
        prefix,
        sendCommand: (...args) => redis.call(...args),
    });
}

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: env.nodeEnv === "production" ? 200 : 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: createStore("rl:api:v2:"),
    message: { message: "Too many requests, please try again later." },
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Only count failed login/register attempts
    store: createStore("rl:auth:"),
    message: { message: "Too many auth attempts, please try again in 15 minutes." },
});