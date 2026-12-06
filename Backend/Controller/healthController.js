const mongoose = require("mongoose");
const { Pool } = require("pg");
const env = require("../config/env");

const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

exports.getLiveness = (req, res) => {
  res.status(200).json({
    status: "ok",
    environment: env.nodeEnv,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

exports.getReadiness = async (req, res) => {
  const checks = {
    postgres: "down",
    mongodb: mongoose.connection.readyState === 1 ? "up" : "down",
  };

  try {
    if (process.env.DATABASE_URL) {
      await pgPool.query("SELECT 1");
      checks.postgres = "up";
    }
  } catch {
    checks.postgres = "down";
  }

  const isReady = checks.postgres === "up";
  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ready" : "degraded",
    checks,
    timestamp: new Date().toISOString(),
  });
};
