const Posts = require("../Model/Posts");

exports.getPosts = async (req, res, next) => {
  try {
    const posts = await Posts.find();
    res.status(200).json(posts);
  } catch (error) {
    next(error);
  }
}

exports.getPost = async (req, res, next) => {
  try {
    const post = await Posts.findById(req.params.id)
    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }
    res.status(200).json(post);
  } catch (error) {
    next(error);
  }
}

exports.createPost = async (req, res, next) => {
  try {
    console.log(req.body);
    const post = new Posts(req.body);
    await post.save();
    res.status(201).json({ message: "post created successfully", post })
  } catch (error) {
    next(error);
  }
}

exports.updatePost = async (req, res, next) => {
  try {
    const post = await Posts.findByIdAndUpdate(req.params.id, req.body);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    res.status(200).json({ message: "Post updated successfully", post });
  } catch (error) {
    next(error);
  }
}

exports.deletePost = async (req, res, next) => {
  try {
    const post = await Posts.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }
    res.status(200).json({
      message: "Post deleted successfully",
      post
    });
  } catch (error) {
    next(error);
  }
};
