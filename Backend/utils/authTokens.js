import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      username: user.username,
      name: user.name,
    },
    env.jwtAccessSecret,
    { expiresIn: env.accessTokenExpiresIn }
  );

export const signRefreshToken = (user) =>
  jwt.sign(
    {
      sub: String(user.id),
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: `${env.refreshTokenExpiresDays}d` }
  );

export const getRefreshExpiryDate = () =>
  new Date(Date.now() + env.refreshTokenExpiresDays * 24 * 60 * 60 * 1000);

const baseCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.nodeEnv === "production",
};

export const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("access_token", accessToken, {
    ...baseCookieOptions,
    maxAge: 15 * 60 * 1000,
    path: "/",
  });

  res.cookie("refresh_token", refreshToken, {
    ...baseCookieOptions,
    maxAge: env.refreshTokenExpiresDays * 24 * 60 * 60 * 1000,
    path: "/api/auth",
  });
};

export const clearAuthCookies = (res) => {
  res.clearCookie("access_token", { ...baseCookieOptions, path: "/" });
  res.clearCookie("refresh_token", { ...baseCookieOptions, path: "/api/auth" });
};
