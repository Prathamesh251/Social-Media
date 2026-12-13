import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { invalidateCachePattern } from "../utils/cache.js";

function toSlug(raw) {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const createCommunity = async (req, res, next) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const description =
      typeof req.body.description === "string"
        ? req.body.description.trim()
        : "";
    const slug = toSlug(req.body.slug || name);

    if (name.length < 2 || !slug) {
      throw new AppError("Community name must be at least 2 characters", 400);
    }

    const existing = await db.orm.public.Community.where({ slug }).first();
    if (existing) {
      throw new AppError("A community with this slug already exists", 409);
    }

    const community = await db.orm.public.Community.create({
      name,
      slug,
      description,
      creatorId: req.user.id,
    });

    await db.orm.public.CommunityMember.create({
      communityId: community.id,
      userId: req.user.id,
      role: "ADMIN",
    });

    res.status(201).json({
      message: "Community created successfully",
      community: {
        ...community,
        memberCount: 1,
        myRole: "ADMIN",
        isMember: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCommunities = async (req, res, next) => {
  try {
    const communities = await db.orm.public.Community.orderBy((c) =>
      c.createdAt.desc()
    ).all();

    const currentUserId = req.user?.id ?? null;

    const formatted = await Promise.all(
      communities.map(async (c) => {
        const members = await db.orm.public.CommunityMember.where({
          communityId: c.id,
        }).all();
        const myMembership = currentUserId
          ? members.find((m) => m.userId === currentUserId)
          : null;

        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          avatarUrl: c.avatarUrl ?? null,
          creatorId: c.creatorId,
          createdAt: c.createdAt,
          memberCount: members.length,
          isMember: Boolean(myMembership),
          myRole: myMembership?.role ?? null,
        };
      })
    );

    res.json({ communities: formatted });
  } catch (error) {
    next(error);
  }
};

export const getCommunityBySlug = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const members = await db.orm.public.CommunityMember.where({
      communityId: community.id,
    }).all();

    const myMembership = req.user?.id
      ? members.find((m) => m.userId === req.user.id)
      : null;

    res.json({
      community: {
        ...community,
        memberCount: members.length,
        isMember: Boolean(myMembership),
        myRole: myMembership?.role ?? null,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCommunity = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const membership = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: req.user.id,
    }).first();

    if (!membership || membership.role !== "ADMIN") {
      throw new AppError("Only community admins can update this community", 403);
    }

    const updates = {};
    if (typeof req.body.name === "string" && req.body.name.trim().length >= 2) {
      updates.name = req.body.name.trim();
    }
    if (typeof req.body.description === "string") {
      updates.description = req.body.description.trim();
    }
    if (req.body.avatarUrl !== undefined) {
      updates.avatarUrl = req.body.avatarUrl;
    }

    const updated = await db.orm.public.Community.where({
      id: community.id,
    }).update(updates);

    res.json({
      message: "Community updated successfully",
      community: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const joinCommunity = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const existing = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: req.user.id,
    }).first();

    if (!existing) {
      await db.orm.public.CommunityMember.create({
        communityId: community.id,
        userId: req.user.id,
        role: "MEMBER",
      });
    }

    const members = await db.orm.public.CommunityMember.where({
      communityId: community.id,
    }).all();

    res.json({
      message: "Joined community",
      isMember: true,
      myRole: existing?.role || "MEMBER",
      memberCount: members.length,
    });
  } catch (error) {
    next(error);
  }
};

export const leaveCommunity = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const existing = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: req.user.id,
    }).first();

    if (!existing) {
      throw new AppError("You are not a member of this community", 400);
    }

    if (existing.role === "ADMIN") {
      const admins = await db.orm.public.CommunityMember.where({
        communityId: community.id,
        role: "ADMIN",
      }).all();
      if (admins.length <= 1) {
        throw new AppError(
          "You are the only admin and cannot leave this community",
          400
        );
      }
    }

    await db.orm.public.CommunityMember.where({ id: existing.id }).delete();

    const members = await db.orm.public.CommunityMember.where({
      communityId: community.id,
    }).all();

    res.json({
      message: "Left community",
      isMember: false,
      myRole: null,
      memberCount: members.length,
    });
  } catch (error) {
    next(error);
  }
};

export const getCommunityPosts = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const posts = await db.orm.public.Post.where({ communityId: community.id })
      .include("comments")
      .include("user")
      .include("postReactions")
      .include("bookmarks")
      .orderBy((p) => p.id.desc())
      .all();

    // Pinned posts first, then newest
    const sorted = [...posts].sort(
      (a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned))
    );

    const currentUserId = req.user?.id ?? null;

    res.json({
      posts: sorted.map((p) => {
        const reactionsList = Array.isArray(p.postReactions)
          ? p.postReactions
          : [];
        const bookmarksList = Array.isArray(p.bookmarks) ? p.bookmarks : [];
        const myReaction = currentUserId
          ? reactionsList.find((r) => r.userId === currentUserId)
          : null;
        const bookmarked = currentUserId
          ? bookmarksList.some((b) => b.userId === currentUserId)
          : false;

        return {
          id: p.id,
          title: p.title,
          body: p.body,
          imageUrl: p.imageUrl ?? null,
          mediaUrls: Array.isArray(p.mediaUrls) ? p.mediaUrls : [],
          isPinned: Boolean(p.isPinned),
          communityId: p.communityId ?? null,
          community: {
            id: community.id,
            name: community.name,
            slug: community.slug,
          },
          userId: p.userId ?? null,
          author: p.user
            ? {
                id: p.user.id,
                name: p.user.name,
                username: p.user.username,
                avatarUrl: p.user.avatarUrl ?? null,
              }
            : null,
          tags: p.tags ?? [],
          views: p.views ?? 0,
          reactions: {
            likes: p.likes ?? 0,
            dislikes: p.dislikes ?? 0,
          },
          likedByMe: myReaction?.type === "LIKE",
          dislikedByMe: myReaction?.type === "DISLIKE",
          bookmarked,
          comments: Array.isArray(p.comments) ? p.comments : [],
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

async function requireCommunityRole(slug, userId, allowedRoles = ["ADMIN", "MODERATOR"]) {
  const community = await db.orm.public.Community.where({
    slug: toSlug(slug || ""),
  }).first();
  if (!community) {
    throw new AppError("Community not found", 404);
  }
  const membership = await db.orm.public.CommunityMember.where({
    communityId: community.id,
    userId,
  }).first();
  if (!membership || !allowedRoles.includes(membership.role)) {
    throw new AppError("You do not have moderation permissions", 403);
  }
  return { community, membership };
}

export const togglePinPost = async (req, res, next) => {
  try {
    const { community } = await requireCommunityRole(
      req.params.slug,
      req.user.id,
      ["ADMIN", "MODERATOR"]
    );
    const postId = Number(req.params.postId);
    const post = await db.orm.public.Post.where({ id: postId }).first();
    if (!post || post.communityId !== community.id) {
      throw new AppError("Post not found in this community", 404);
    }

    const updated = await db.orm.public.Post.where({ id: postId }).update({
      isPinned: !post.isPinned,
    });
    await invalidateCachePattern("posts:feed:*");

    res.json({
      message: updated.isPinned ? "Post pinned" : "Post unpinned",
      isPinned: updated.isPinned,
    });
  } catch (error) {
    next(error);
  }
};

export const moderateDeletePost = async (req, res, next) => {
  try {
    const { community } = await requireCommunityRole(
      req.params.slug,
      req.user.id,
      ["ADMIN", "MODERATOR"]
    );
    const postId = Number(req.params.postId);
    const post = await db.orm.public.Post.where({ id: postId }).first();
    if (!post || post.communityId !== community.id) {
      throw new AppError("Post not found in this community", 404);
    }

    await db.orm.public.Post.where({ id: postId }).delete();
    await invalidateCachePattern("posts:feed:*");

    res.json({ message: "Post removed by moderator", postId });
  } catch (error) {
    next(error);
  }
};

export const getCommunityMembers = async (req, res, next) => {
  try {
    const slug = toSlug(req.params.slug || "");
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const members = await db.orm.public.CommunityMember.where({
      communityId: community.id,
    })
      .include("user")
      .all();

    res.json({
      members: members.map((m) => ({
        id: m.id,
        role: m.role,
        joinedAt: m.joinedAt,
        user: m.user
          ? {
              id: m.user.id,
              name: m.user.name,
              username: m.user.username,
              avatarUrl: m.user.avatarUrl ?? null,
            }
          : null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const updateMemberRole = async (req, res, next) => {
  try {
    const { community } = await requireCommunityRole(
      req.params.slug,
      req.user.id,
      ["ADMIN"]
    );
    const targetUserId = Number(req.params.userId);
    const role = req.body.role;
    if (!["MODERATOR", "MEMBER"].includes(role)) {
      throw new AppError("Role must be MODERATOR or MEMBER", 400);
    }
    if (targetUserId === req.user.id) {
      throw new AppError("Cannot change your own admin role", 400);
    }

    const target = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: targetUserId,
    }).first();
    if (!target) {
      throw new AppError("Member not found", 404);
    }

    const updated = await db.orm.public.CommunityMember.where({
      id: target.id,
    }).update({ role });

    res.json({ message: "Member role updated", member: updated });
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const { community, membership } = await requireCommunityRole(
      req.params.slug,
      req.user.id,
      ["ADMIN", "MODERATOR"]
    );
    const targetUserId = Number(req.params.userId);
    if (targetUserId === req.user.id) {
      throw new AppError("Cannot remove yourself", 400);
    }

    const target = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: targetUserId,
    }).first();
    if (!target) {
      throw new AppError("Member not found", 404);
    }
    if (target.role === "ADMIN" || (target.role === "MODERATOR" && membership.role !== "ADMIN")) {
      throw new AppError("Insufficient permissions to remove this member", 403);
    }

    await db.orm.public.CommunityMember.where({ id: target.id }).delete();

    res.json({ message: "Member removed from community", userId: targetUserId });
  } catch (error) {
    next(error);
  }
};
