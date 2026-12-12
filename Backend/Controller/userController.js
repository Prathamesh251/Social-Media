import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { createAndSendNotification } from "../utils/notify.js";

const parseUserId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const sanitizePublicUser = (user) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  bio: user.bio ?? "",
  avatarUrl: user.avatarUrl ?? null,
  createdAt: user.createdAt,
});

export const searchUsers = async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    if (!q) {
      return res.status(200).json({ users: [] });
    }
    const cleanQ = q.startsWith("@") ? q.slice(1) : q;

    const allUsers = await db.orm.public.User.all();
    const matched = allUsers
      .filter(
        (u) =>
          u.name?.toLowerCase().includes(cleanQ) ||
          u.username?.toLowerCase().includes(cleanQ)
      )
      .slice(0, 6)
      .map(sanitizePublicUser);

    res.status(200).json({ users: matched });
  } catch (error) {
    next(error);
  }
};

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
    if (req.body.avatarUrl !== undefined) updates.avatarUrl = req.body.avatarUrl;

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

      await createAndSendNotification({
        recipientId: targetId,
        senderId: req.user.id,
        type: "FOLLOW",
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

export const getFollowers = async (req, res, next) => {
  try {
    const username = String(req.params.username || "")
      .trim()
      .toLowerCase();

    const user = await db.orm.public.User.where({ username }).first();
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const follows = await db.orm.public.Follow.where({
      followingId: user.id,
    })
      .include("follower")
      .orderBy((f) => f.createdAt.desc())
      .all();

    res.status(200).json({
      followers: follows
        .map((f) => f.follower)
        .filter(Boolean)
        .map(sanitizePublicUser),
    });
  } catch (error) {
    next(error);
  }
};

export const getFollowing = async (req, res, next) => {
  try {
    const username = String(req.params.username || "")
      .trim()
      .toLowerCase();

    const user = await db.orm.public.User.where({ username }).first();
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const follows = await db.orm.public.Follow.where({
      followerId: user.id,
    })
      .include("following")
      .orderBy((f) => f.createdAt.desc())
      .all();

    res.status(200).json({
      following: follows
        .map((f) => f.following)
        .filter(Boolean)
        .map(sanitizePublicUser),
    });
  } catch (error) {
    next(error);
  }
};

export const getMyActivity = async (req, res, next) => {
  try {
    const comments = await db.orm.public.Comment.where({
      userId: req.user.id,
    })
      .include("post")
      .orderBy((c) => c.createdAt.desc())
      .all();

    const reactions = await db.orm.public.PostReaction.where({
      userId: req.user.id,
      type: "LIKE",
    })
      .include("post")
      .orderBy((r) => r.createdAt.desc())
      .all();

    res.status(200).json({
      comments: comments.map((c) => ({
        id: c.id,
        body: c.body,
        postId: c.postId,
        postTitle: c.post?.title || "Post",
        createdAt: c.createdAt,
      })),
      likedPosts: reactions
        .map((r) => r.post)
        .filter(Boolean)
        .map((p) => ({
          id: p.id,
          title: p.title,
          createdAt: p.createdAt,
        })),
    });
  } catch (error) {
    next(error);
  }
};
