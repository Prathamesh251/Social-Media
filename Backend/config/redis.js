import Redis from "ioredis";
import env from "./env.js";

const redis = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
});

redis.on("connect", () => {
    console.log("Redis connected");
});

redis.on("error", (err) => {
    console.error("Redis error:", err.message);
});

export async function connectRedis() {
  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    await redis.ping();
  } catch (err) {
    console.warn("Redis unavailable, continuing without Redis:", err.message);
  }
}

export default redis;