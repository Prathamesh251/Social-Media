import express from "express";
import {
  getPosts,
  getPost,
  createPost,
  updatePost,
  updatePostStats,
  deletePost,
  addComment,
} from "../Controller/postController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import {
  createPostSchema,
  updatePostSchema,
  updatePostStatsSchema,
  addCommentSchema,
} from "../validators/postValidator.js";

const postRouter = express.Router();

postRouter.get("/", getPosts);
postRouter.get("/:id", getPost);
postRouter.post("/", requireAuth, validate(createPostSchema), createPost);
postRouter.patch("/:id", requireAuth, validate(updatePostSchema), updatePost);
postRouter.patch(
  "/:id/stats",
  requireAuth,
  validate(updatePostStatsSchema),
  updatePostStats
);
postRouter.delete("/:id", requireAuth, deletePost);
postRouter.post(
  "/:id/comments",
  requireAuth,
  validate(addCommentSchema),
  addComment
);

export default postRouter;
