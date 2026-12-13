import argon2 from "argon2";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import {
  clearAuthCookies,
  getRefreshExpiryDate,
  hashToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
} from "../utils/authTokens.js";

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  email: user.email,
  bio: user.bio ?? "",
  avatarUrl: user.avatarUrl ?? null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const issueSession = async (req, res, user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await db.orm.public.Session.create({
    tokenHash: hashToken(refreshToken),
    userId: user.id,
    userAgent: req.headers["user-agent"] || null,
    expiresAt: getRefreshExpiryDate(),
  });

  setAuthCookies(res, accessToken, refreshToken);
};

export const register = async (req, res, next) => {
  try {
    const { name, username, email, password, bio } = req.body;

    const existingEmail = await db.orm.public.User.where({ email }).first();
    if (existingEmail) {
      throw new AppError("An account with this email already exists", 409);
    }

    const existingUsername = await db.orm.public.User.where({
      username,
    }).first();
    if (existingUsername) {
      throw new AppError("This username is already taken", 409);
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });

    const user = await db.orm.public.User.create({
      name,
      username,
      email,
      passwordHash,
      bio: bio || null,
    });

    await issueSession(req, res, user);

    res.status(201).json({
      message: "Account created successfully",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await db.orm.public.User.where({ email }).first();
    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, password);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    await issueSession(req, res, user);

    res.status(200).json({
      message: "Logged in successfully",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      throw new AppError("Refresh token missing", 401);
    }

    let payload;
    try {
      payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
    } catch {
      clearAuthCookies(res);
      throw new AppError("Invalid or expired refresh token", 401);
    }

    const currentHash = hashToken(refreshToken);
    const session = await db.orm.public.Session.where({
      tokenHash: currentHash,
    }).first();

    if (
      !session ||
      session.revokedAt ||
      new Date(session.expiresAt) <= new Date()
    ) {
      clearAuthCookies(res);
      throw new AppError("Session expired or revoked", 401);
    }

    const user = await db.orm.public.User.where({
      id: Number(payload.sub),
    }).first();
    if (!user) {
      clearAuthCookies(res);
      throw new AppError("User not found", 401);
    }

    // Rotate refresh token on each refresh
    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);

    await db.orm.public.Session.where({ id: session.id }).update({
      tokenHash: hashToken(newRefreshToken),
      expiresAt: getRefreshExpiryDate(),
    });

    setAuthCookies(res, newAccessToken, newRefreshToken);

    res.status(200).json({
      message: "Session refreshed",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (refreshToken) {
      await db.orm.public.Session.where({
        tokenHash: hashToken(refreshToken),
      }).update({
        revokedAt: new Date(),
      });
    }

    clearAuthCookies(res);
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await db.orm.public.User.where({ id: req.user.id })
      .include("followers")
      .include("following")
      .first();
    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.status(200).json({
      user: {
        ...sanitizeUser(user),
        followersCount: (user.followers ?? []).length,
        followingCount: (user.following ?? []).length,
      },
    });
  } catch (error) {
    next(error);
  }
};
