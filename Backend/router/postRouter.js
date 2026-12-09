import express from "express";
import {
  getPosts,
  getPost,
  createPost,
  updatePost,
  updatePostStats,
  reactToPost,
  getPostLikes,
  toggleBookmark,
  deletePost,
  addComment,
  deleteComment,
} from "../Controller/postController.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import {
  createPostSchema,
  updatePostSchema,
  updatePostStatsSchema,
  reactPostSchema,
  addCommentSchema,
} from "../validators/postValidator.js";

const postRouter = express.Router();

postRouter.get("/", optionalAuth, getPosts);
postRouter.get("/:id", optionalAuth, getPost);
postRouter.post("/", requireAuth, validate(createPostSchema), createPost);
postRouter.patch("/:id", requireAuth, validate(updatePostSchema), updatePost);
postRouter.patch(
  "/:id/stats",
  requireAuth,
  validate(updatePostStatsSchema),
  updatePostStats
);
postRouter.get("/:id/likes", optionalAuth, getPostLikes);
postRouter.post(
  "/:id/react",
  requireAuth,
  validate(reactPostSchema),
  reactToPost
);
postRouter.post("/:id/bookmark", requireAuth, toggleBookmark);
postRouter.delete("/:id", requireAuth, deletePost);
postRouter.post(
  "/:id/comments",
  requireAuth,
  validate(addCommentSchema),
  addComment
);
postRouter.delete("/:id/comments/:commentId", requireAuth, deleteComment);

export default postRouter;
