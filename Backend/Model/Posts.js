const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },

  body: {
    type: String,
    required: true,
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  reactions: {
    likes: {
      type: Number,
      default: 0,
    },
    comments:{
      type: String,
      default: "",
    },
  },

  tags: [String],

  views: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model("Post", postSchema);