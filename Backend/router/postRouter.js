import express from "express";
import {
  getPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  addComment,
} from "../Controller/postController.js";
import validate from "../middleware/validate.js";
import {
  createPostSchema,
  updatePostSchema,
  addCommentSchema,
} from "../validators/postValidator.js";

const postRouter = express.Router();

postRouter.get("/", getPosts);
postRouter.get("/:id", getPost);
postRouter.post("/", validate(createPostSchema), createPost);
postRouter.patch("/:id", validate(updatePostSchema), updatePost);
postRouter.delete("/:id", deletePost);
postRouter.post("/:id/comments", validate(addCommentSchema), addComment);

export default postRouter;
