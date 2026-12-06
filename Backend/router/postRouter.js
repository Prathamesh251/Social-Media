const postController = require('../Controller/postController')
const express = require("express");

const postRouter = express.Router();

postRouter.get("/", postController.getPosts);
postRouter.get("/:id", postController.getPost);
postRouter.post("/", postController.createPost);
postRouter.patch("/:id", postController.updatePost);
postRouter.delete("/:id", postController.deletePost);

module.exports = postRouter