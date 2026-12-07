import "dotenv/config";

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL || "",
  corsOrigin: process.env.CORS_ORIGIN || "*",
};

if (!env.databaseUrl) {
  console.error("Missing required environment variable: DATABASE_URL");
  process.exit(1);
}

export default env;
