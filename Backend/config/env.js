require("dotenv").config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "",
  corsOrigin: process.env.CORS_ORIGIN || "*",
};

if (!env.mongoUri) {
  console.error("Missing required environment variable: MONGO_URI");
  process.exit(1);
}

module.exports = env;
