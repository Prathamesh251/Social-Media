const express = require("express");
const postController = require("../Controller/postController");

const postRouter = express.Router();

postRouter.get("/", postController.getPosts);
postRouter.get("/:id", postController.getPost);
postRouter.post("/", postController.createPost);
postRouter.patch("/:id", postController.updatePost);
postRouter.delete("/:id", postController.deletePost);
postRouter.post("/:id/comments", postController.addComment);

module.exports = postRouter;
