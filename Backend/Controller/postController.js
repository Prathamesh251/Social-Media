import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { createAndSendNotification } from "../utils/notify.js";
import {
  getCache,
  setCache,
  invalidateCachePattern,
} from "../utils/cache.js";

const parsePostId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const formatComment = (comment) => ({
  id: comment.id,
  body: comment.body,
  postId: comment.postId,
  createdAt: comment.createdAt,
  user: {
    id: comment.userId ?? 1,
    username: comment.authorUsername || "guest",
    fullName: comment.authorName || "Guest User",
  },
});

const formatPost = (post, currentUserId = null) => {
  const reactionsList = Array.isArray(post.postReactions)
    ? post.postReactions
    : [];
  const bookmarksList = Array.isArray(post.bookmarks) ? post.bookmarks : [];

  const myReaction = currentUserId
    ? reactionsList.find((r) => r.userId === currentUserId)
    : null;
  const bookmarked = currentUserId
    ? bookmarksList.some((b) => b.userId === currentUserId)
    : false;

  return {
    id: post.id,
    title: post.title,
    body: post.body,
    imageUrl: post.imageUrl ?? null,
    mediaUrls: Array.isArray(post.mediaUrls) ? post.mediaUrls : [],
    isPinned: Boolean(post.isPinned),
    communityId: post.communityId ?? null,
    community: post.community
      ? {
          id: post.community.id,
          name: post.community.name,
          slug: post.community.slug,
        }
      : null,
    userId: post.userId ?? null,
    author: post.user
      ? {
          id: post.user.id,
          name: post.user.name,
          username: post.user.username,
          avatarUrl: post.user.avatarUrl ?? null,
        }
      : null,
    tags: post.tags ?? [],
    views: post.views ?? 0,
    reactions: {
      likes: post.likes ?? 0,
      dislikes: post.dislikes ?? 0,
    },
    likedByMe: myReaction?.type === "LIKE",
    dislikedByMe: myReaction?.type === "DISLIKE",
    bookmarked,
    comments: Array.isArray(post.comments)
      ? [...post.comments]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .map(formatComment)
      : [],
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
};

const fetchFullPostById = (id) =>
  db.orm.public.Post.where({ id })
    .include("comments")
    .include("user")
    .include("community")
    .include("postReactions")
    .include("bookmarks")
    .first();

export const getPosts = async (req, res, next) => {
  try {
    const cacheKey = `posts:feed:v3:${req.user?.id || "anon"}:${req.originalUrl}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isInteger(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, 50)
        : 10;

    const rawCursor = req.query.cursor ? Number(req.query.cursor) : null;
    const cursor =
      rawCursor !== null && Number.isInteger(rawCursor) && rawCursor > 0
        ? rawCursor
        : null;

    let query = db.orm.public.Post.include("comments")
      .include("user")
      .include("community")
      .include("postReactions")
      .include("bookmarks");

    const communityId = req.query.communityId ? Number(req.query.communityId) : null;
    const filterUserId = req.query.userId ? Number(req.query.userId) : null;

    if (filterUserId && Number.isInteger(filterUserId) && filterUserId > 0) {
      query = query.where({ userId: filterUserId });
    } else if (communityId && Number.isInteger(communityId) && communityId > 0) {
      query = query.where({ communityId });
    }

    if (cursor !== null) {
      query = query.where((p) => p.id.lt(cursor));
    }

    const search = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const tagFilter = typeof req.query.tag === "string" ? req.query.tag.trim().toLowerCase() : "";

    if (search || tagFilter) {
      const allRows = await query.orderBy((p) => p.id.desc()).all();
      const currentUserId = req.user?.id ?? null;
      const filtered = allRows.filter((p) => {
        if (tagFilter && !(p.tags || []).some((t) => t.toLowerCase() === tagFilter)) {
          return false;
        }
        if (search) {
          const cleanSearch = search.startsWith("#") ? search.slice(1) : search;
          const inTitle = p.title?.toLowerCase().includes(search);
          const inBody = p.body?.toLowerCase().includes(search);
          const inTags = (p.tags || []).some((t) => t.toLowerCase().includes(cleanSearch));
          const inAuthorName = p.user?.name?.toLowerCase().includes(search);
          const inAuthorUsername = p.user?.username?.toLowerCase().includes(
            search.startsWith("@") ? search.slice(1) : search
          );
          if (!inTitle && !inBody && !inTags && !inAuthorName && !inAuthorUsername) {
            return false;
          }
        }
        return true;
      });
      const items = filtered.slice(0, limit);
      return res.status(200).json({
        posts: items.map((p) => formatPost(p, currentUserId)),
        nextCursor: null,
        hasMore: false,
      });
    }

    const rows = await query
      .orderBy((p) => p.id.desc())
      .limit(limit + 1)
      .all();

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    const currentUserId = req.user?.id ?? null;

    const payload = {
      posts: items.map((p) => formatPost(p, currentUserId)),
      nextCursor,
      hasMore,
    };

    await setCache(cacheKey, payload, 30);

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};

export const getPost = async (req, res, next) => {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      throw new AppError("Post not found", 404);
    }

    const post = await fetchFullPostById(id);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    res.status(200).json(formatPost(post, req.user?.id ?? null));
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const { title, body, tags, reactions, views, imageUrl, mediaUrls, communityId } = req.body;

    if (communityId) {
      const community = await db.orm.public.Community.where({
        id: communityId,
      }).first();
      if (!community) {
        throw new AppError("Community not found", 404);
      }
      const member = await db.orm.public.CommunityMember.where({
        communityId,
        userId: req.user.id,
      }).first();
      if (!member) {
        throw new AppError("Join this community before posting in it", 403);
      }
    }

    const created = await db.orm.public.Post.create({
      title,
      body,
      imageUrl: imageUrl || null,
      mediaUrls: Array.isArray(mediaUrls) ? mediaUrls : [],
      communityId: communityId || null,
      userId: req.user.id,
      tags: Array.isArray(tags) ? tags : [],
      likes: reactions?.likes ?? 0,
      dislikes: reactions?.dislikes ?? 0,
      views: views ?? 0,
    });

    const fullPost = await fetchFullPostById(created.id);
    await invalidateCachePattern("posts:feed:*");

    res.status(201).json({
      message: "Post created successfully",
      post: formatPost(fullPost, req.user.id),
    });
  } catch (error) {
    next(error);
  }
};

export const updatePost = async (req, res, next) => {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      throw new AppError("Post not found", 404);
    }

    const existing = await db.orm.public.Post.where({ id }).first();
    if (!existing) {
      throw new AppError("Post not found", 404);
    }

    if (existing.userId !== req.user.id) {
      throw new AppError("You do not have permission to edit this post", 403);
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.body !== undefined) updates.body = req.body.body;
    if (req.body.tags !== undefined) updates.tags = req.body.tags;

    await db.orm.public.Post.where({ id }).update(updates);

    const updatedPost = await fetchFullPostById(id);

    res.status(200).json({
      message: "Post updated successfully",
      post: formatPost(updatedPost, req.user.id),
    });
  } catch (error) {
    next(error);
  }
};

export const updatePostStats = async (req, res, next) => {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      throw new AppError("Post not found", 404);
    }

    const existing = await db.orm.public.Post.where({ id }).first();
    if (!existing) {
      throw new AppError("Post not found", 404);
    }

    const updates = {};
    if (req.body.views !== undefined) updates.views = req.body.views;
    if (req.body.reactions !== undefined) {
      updates.likes = req.body.reactions.likes;
      updates.dislikes = req.body.reactions.dislikes;
    }

    await db.orm.public.Post.where({ id }).update(updates);

    const updatedPost = await fetchFullPostById(id);

    res.status(200).json({
      message: "Post stats updated",
      post: formatPost(updatedPost, req.user?.id ?? null),
    });
  } catch (error) {
    next(error);
  }
};

export const reactToPost = async (req, res, next) => {
  try {
    const postId = parsePostId(req.params.id);
    if (!postId) {
      throw new AppError("Post not found", 404);
    }

    const existingPost = await db.orm.public.Post.where({ id: postId }).first();
    if (!existingPost) {
      throw new AppError("Post not found", 404);
    }

    const { type } = req.body;
    const existingReaction = await db.orm.public.PostReaction.where({
      userId: req.user.id,
      postId,
    }).first();

    if (existingReaction) {
      if (existingReaction.type === type) {
        await db.orm.public.PostReaction.where({
          id: existingReaction.id,
        }).delete();
      } else {
        await db.orm.public.PostReaction.where({
          id: existingReaction.id,
        }).update({ type });
      }
    } else {
      await db.orm.public.PostReaction.create({
        userId: req.user.id,
        postId,
        type,
      });
    }

    const allReactions = await db.orm.public.PostReaction.where({
      postId,
    }).all();
    const likes = allReactions.filter((r) => r.type === "LIKE").length;
    const dislikes = allReactions.filter((r) => r.type === "DISLIKE").length;

    await db.orm.public.Post.where({ id: postId }).update({ likes, dislikes });

    const updatedPost = await fetchFullPostById(postId);
    await invalidateCachePattern("posts:feed:*");

    if (req.body.type === "LIKE" && updatedPost?.userId) {
      await createAndSendNotification({
        recipientId: updatedPost.userId,
        senderId: req.user.id,
        type: "LIKE",
        postId,
      });
    }

    res.status(200).json({
      message: "Reaction updated",
      post: formatPost(updatedPost, req.user.id),
    });
  } catch (error) {
    next(error);
  }
};

export const getPostLikes = async (req, res, next) => {
  try {
    const postId = parsePostId(req.params.id);
    if (!postId) {
      throw new AppError("Post not found", 404);
    }

    const existingPost = await db.orm.public.Post.where({ id: postId }).first();
    if (!existingPost) {
      throw new AppError("Post not found", 404);
    }

    const reactions = await db.orm.public.PostReaction.where({
      postId,
      type: "LIKE",
    })
      .include("user")
      .orderBy((r) => r.createdAt.desc())
      .all();

    const likes = reactions
      .map((r) => r.user)
      .filter(Boolean)
      .map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
      }));

    res.status(200).json({ likes });
  } catch (error) {
    next(error);
  }
};

export const toggleBookmark = async (req, res, next) => {
  try {
    const postId = parsePostId(req.params.id);
    if (!postId) {
      throw new AppError("Post not found", 404);
    }

    const existingPost = await db.orm.public.Post.where({ id: postId }).first();
    if (!existingPost) {
      throw new AppError("Post not found", 404);
    }

    const existing = await db.orm.public.Bookmark.where({
      userId: req.user.id,
      postId,
    }).first();

    let bookmarked;
    if (existing) {
      await db.orm.public.Bookmark.where({ id: existing.id }).delete();
      bookmarked = false;
    } else {
      await db.orm.public.Bookmark.create({
        userId: req.user.id,
        postId,
      });
      bookmarked = true;
    }

    res.status(200).json({
      message: bookmarked ? "Post bookmarked" : "Bookmark removed",
      postId,
      bookmarked,
    });
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      throw new AppError("Post not found", 404);
    }

    const existing = await db.orm.public.Post.where({ id }).first();
    if (!existing) {
      throw new AppError("Post not found", 404);
    }

    if (existing.userId !== req.user.id) {
      throw new AppError("You do not have permission to delete this post", 403);
    }

    await db.orm.public.Post.where({ id }).delete();

    res.status(200).json({
      message: "Post deleted successfully",
      post: formatPost(existing),
    });
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req, res, next) => {
  try {
    const postId = parsePostId(req.params.id);
    if (!postId) {
      throw new AppError("Post not found", 404);
    }

    const existingPost = await db.orm.public.Post.where({ id: postId }).first();
    if (!existingPost) {
      throw new AppError("Post not found", 404);
    }

    const { body } = req.body;

    const comment = await db.orm.public.Comment.create({
      body,
      postId,
      userId: req.user.id,
      authorName: req.user.name || req.user.username,
      authorUsername: req.user.username,
    });

    const updatedPost = await fetchFullPostById(postId);
    await invalidateCachePattern("posts:feed:*");

    if (updatedPost?.userId) {
      await createAndSendNotification({
        recipientId: updatedPost.userId,
        senderId: req.user.id,
        type: "COMMENT",
        postId,
        commentId: comment.id,
      });
    }

    res.status(201).json({
      message: "Comment added successfully",
      comment: formatComment(comment),
      post: formatPost(updatedPost, req.user.id),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const postId = parsePostId(req.params.id);
    const commentId = parsePostId(req.params.commentId);
    if (!postId || !commentId) {
      throw new AppError("Comment not found", 404);
    }

    const comment = await db.orm.public.Comment.where({
      id: commentId,
    }).first();
    if (!comment || comment.postId !== postId) {
      throw new AppError("Comment not found", 404);
    }

    if (comment.userId !== req.user.id) {
      throw new AppError(
        "You do not have permission to delete this comment",
        403
      );
    }

    await db.orm.public.Comment.where({ id: commentId }).delete();

    res.status(200).json({
      message: "Comment deleted successfully",
      postId,
      commentId,
    });
  } catch (error) {
    next(error);
  }
};
