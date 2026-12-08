import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";

const parseUserId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const sanitizePublicUser = (user) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  bio: user.bio ?? "",
  createdAt: user.createdAt,
});

export const getProfileByUsername = async (req, res, next) => {
  try {
    const username = String(req.params.username || "")
      .trim()
      .toLowerCase();

    const user = await db.orm.public.User.where({ username })
      .include("followers")
      .include("following")
      .include("posts")
      .first();

    if (!user) {
      throw new AppError("User not found", 404);
    }

    const followers = user.followers ?? [];
    const following = user.following ?? [];
    const posts = user.posts ?? [];
    const isFollowing = req.user
      ? followers.some((f) => f.followerId === req.user.id)
      : false;

    res.status(200).json({
      user: {
        ...sanitizePublicUser(user),
        followersCount: followers.length,
        followingCount: following.length,
        postsCount: posts.length,
        isFollowing,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.bio !== undefined) updates.bio = req.body.bio;

    await db.orm.public.User.where({ id: req.user.id }).update(updates);

    const updated = await db.orm.public.User.where({ id: req.user.id })
      .include("followers")
      .include("following")
      .first();

    if (!updated) {
      throw new AppError("User not found", 404);
    }

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        ...sanitizePublicUser(updated),
        email: updated.email,
        followersCount: (updated.followers ?? []).length,
        followingCount: (updated.following ?? []).length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const followUser = async (req, res, next) => {
  try {
    const targetId = parseUserId(req.params.id);
    if (!targetId) {
      throw new AppError("User not found", 404);
    }

    if (targetId === req.user.id) {
      throw new AppError("You cannot follow yourself", 400);
    }

    const target = await db.orm.public.User.where({ id: targetId }).first();
    if (!target) {
      throw new AppError("User not found", 404);
    }

    const existing = await db.orm.public.Follow.where({
      followerId: req.user.id,
      followingId: targetId,
    }).first();

    if (!existing) {
      await db.orm.public.Follow.create({
        followerId: req.user.id,
        followingId: targetId,
      });
    }

    const followers = await db.orm.public.Follow.where({
      followingId: targetId,
    }).all();

    res.status(200).json({
      message: "Following user",
      following: true,
      followersCount: followers.length,
    });
  } catch (error) {
    next(error);
  }
};

export const unfollowUser = async (req, res, next) => {
  try {
    const targetId = parseUserId(req.params.id);
    if (!targetId) {
      throw new AppError("User not found", 404);
    }

    await db.orm.public.Follow.where({
      followerId: req.user.id,
      followingId: targetId,
    }).delete();

    const followers = await db.orm.public.Follow.where({
      followingId: targetId,
    }).all();

    res.status(200).json({
      message: "Unfollowed user",
      following: false,
      followersCount: followers.length,
    });
  } catch (error) {
    next(error);
  }
};
