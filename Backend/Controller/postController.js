const mongoose = require("mongoose");
const Posts = require("../Model/Posts");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

exports.getPosts = async (req, res, next) => {
  try {
    const posts = await Posts.find().sort({ createdAt: -1 });
    res.status(200).json(posts);
  } catch (error) {
    next(error);
  }
};

exports.getPost = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Post not found" });
    }
    const post = await Posts.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    res.status(200).json(post);
  } catch (error) {
    next(error);
  }
};

exports.createPost = async (req, res, next) => {
  try {
    const { title, body, userId, tags, reactions, views } = req.body;
    const post = new Posts({
      title,
      body,
      userId: userId !== undefined ? String(userId) : "1",
      tags: Array.isArray(tags) ? tags : [],
      reactions: reactions || { likes: 0, dislikes: 0 },
      views: typeof views === "number" ? views : 0,
    });
    await post.save();
    res.status(201).json({ message: "Post created successfully", post });
  } catch (error) {
    next(error);
  }
};

exports.updatePost = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const allowedFields = ["title", "body", "tags", "reactions", "views"];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const post = await Posts.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.status(200).json({ message: "Post updated successfully", post });
  } catch (error) {
    next(error);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Post not found" });
    }
    const post = await Posts.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    res.status(200).json({ message: "Post deleted successfully", post });
  } catch (error) {
    next(error);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Post not found" });
    }
    const { body, user } = req.body;
    if (!body || !String(body).trim()) {
      return res.status(400).json({ message: "Comment body is required" });
    }

    const post = await Posts.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const newComment = {
      body: String(body).trim(),
      user: {
        id: user?.id ? String(user.id) : "1",
        username: user?.username || "guest",
        fullName: user?.name || user?.fullName || "Guest User",
      },
      createdAt: new Date(),
    };

    post.comments.unshift(newComment);
    await post.save();

    res.status(201).json({
      message: "Comment added successfully",
      comment: post.comments[0],
      post,
    });
  } catch (error) {
    next(error);
  }
};
