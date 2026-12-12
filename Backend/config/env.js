import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  databaseUrl: process.env.DATABASE_URL || "",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-in-production",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-in-production",
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
  refreshTokenExpiresDays: Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) || 7,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
};

if (!env.databaseUrl) {
  console.error("Missing required environment variable: DATABASE_URL");
  process.exit(1);
}

if (
  nodeEnv === "production" &&
  (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET)
) {
  console.error(
    "Missing required production secrets: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET"
  );
  process.exit(1);
}

export default env;
