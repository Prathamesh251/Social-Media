import pg from "pg";
import env from "../config/env.js";

const { Pool } = pg;

const pgPool = new Pool({
  connectionString: env.databaseUrl,
});

export const getLiveness = (req, res) => {
  res.status(200).json({
    status: "ok",
    environment: env.nodeEnv,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

export const getReadiness = async (req, res) => {
  let postgresStatus = "down";

  try {
    await pgPool.query("SELECT 1");
    postgresStatus = "up";
  } catch {
    postgresStatus = "down";
  }

  const isReady = postgresStatus === "up";
  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ready" : "degraded",
    checks: {
      postgres: postgresStatus,
    },
    timestamp: new Date().toISOString(),
  });
};
