import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { AppError } from "./errorHandler.js";

const extractAccessToken = (req) => {
  if (req.cookies?.access_token) {
    return req.cookies.access_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

export const requireAuth = (req, res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    req.user = {
      id: Number(payload.sub),
      email: payload.email,
      username: payload.username,
      name: payload.name || payload.username,
    };
    next();
  } catch {
    next(new AppError("Invalid or expired session", 401));
  }
};

export const optionalAuth = (req, res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    req.user = {
      id: Number(payload.sub),
      email: payload.email,
      username: payload.username,
      name: payload.name || payload.username,
    };
  } catch {
    // Ignore invalid optional token
  }
  next();
};
