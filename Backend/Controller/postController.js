import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";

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

const formatPost = (post) => ({
  id: post.id,
  title: post.title,
  body: post.body,
  userId: post.userId ?? null,
  author: post.user
    ? {
        id: post.user.id,
        name: post.user.name,
        username: post.user.username,
      }
    : null,
  tags: post.tags ?? [],
  views: post.views ?? 0,
  reactions: {
    likes: post.likes ?? 0,
    dislikes: post.dislikes ?? 0,
  },
  comments: Array.isArray(post.comments)
    ? [...post.comments]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(formatComment)
    : [],
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

export const getPosts = async (req, res, next) => {
  try {
    const posts = await db.orm.public.Post.include("comments")
      .include("user")
      .orderBy((p) => p.createdAt.desc())
      .all();

    res.status(200).json(posts.map(formatPost));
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

    const post = await db.orm.public.Post.where({ id })
      .include("comments")
      .include("user")
      .first();

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    res.status(200).json(formatPost(post));
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const { title, body, tags, reactions, views } = req.body;

    const created = await db.orm.public.Post.create({
      title,
      body,
      userId: req.user.id,
      tags: Array.isArray(tags) ? tags : [],
      likes: reactions?.likes ?? 0,
      dislikes: reactions?.dislikes ?? 0,
      views: views ?? 0,
    });

    const fullPost = await db.orm.public.Post.where({ id: created.id })
      .include("comments")
      .include("user")
      .first();

    res.status(201).json({
      message: "Post created successfully",
      post: formatPost(fullPost),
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

    const updatedPost = await db.orm.public.Post.where({ id })
      .include("comments")
      .include("user")
      .first();

    res.status(200).json({
      message: "Post updated successfully",
      post: formatPost(updatedPost),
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

    const updatedPost = await db.orm.public.Post.where({ id })
      .include("comments")
      .include("user")
      .first();

    res.status(200).json({
      message: "Post stats updated",
      post: formatPost(updatedPost),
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

    const updatedPost = await db.orm.public.Post.where({ id: postId })
      .include("comments")
      .include("user")
      .first();

    res.status(201).json({
      message: "Comment added successfully",
      comment: formatComment(comment),
      post: formatPost(updatedPost),
    });
  } catch (error) {
    next(error);
  }
};
