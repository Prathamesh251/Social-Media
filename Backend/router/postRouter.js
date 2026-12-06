const express = require("express");
const postController = require("../Controller/postController");
const validate = require("../middleware/validate");
const {
  createPostSchema,
  updatePostSchema,
  addCommentSchema,
} = require("../validators/postValidator");

const postRouter = express.Router();

postRouter.get("/", postController.getPosts);
postRouter.get("/:id", postController.getPost);
postRouter.post("/", validate(createPostSchema), postController.createPost);
postRouter.patch("/:id", validate(updatePostSchema), postController.updatePost);
postRouter.delete("/:id", postController.deletePost);
postRouter.post(
  "/:id/comments",
  validate(addCommentSchema),
  postController.addComment
);

module.exports = postRouter;
