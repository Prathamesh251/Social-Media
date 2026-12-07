import { ZodError } from "zod";
import env from "../config/env.js";

export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

export const errorHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return res.status(400).json({
      message: errors[0]?.message || "Validation failed",
      errors,
    });
  }

  // PostgreSQL constraint errors
  if (err?.code === "23505") {
    return res.status(409).json({ message: "Resource already exists" });
  }
  if (err?.code === "23503") {
    return res.status(400).json({ message: "Invalid reference ID" });
  }
  if (err?.code === "22P02") {
    return res.status(400).json({ message: "Invalid input syntax" });
  }

  const status = err?.status || 500;
  const response = {
    message:
      status >= 500 && env.nodeEnv === "production"
        ? "Internal server error"
        : err?.message || "Internal server error",
  };

  if (env.nodeEnv !== "production" && status >= 500) {
    console.error(err);
  }

  res.status(status).json(response);
};
