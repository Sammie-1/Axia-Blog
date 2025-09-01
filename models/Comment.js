const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    blog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Blog",
      required: true,
    },
    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
commentSchema.index({ blog: 1, createdAt: -1 });
commentSchema.index({ author: 1 });
commentSchema.index({ status: 1 });

// Ensure author and blog exist
commentSchema.pre("save", async function (next) {
  try {
    const User = mongoose.model("User");
    const Blog = mongoose.model("Blog");

    const [userExists, blogExists] = await Promise.all([
      User.exists({ _id: this.author }),
      Blog.exists({ _id: this.blog }),
    ]);

    if (!userExists) {
      throw new Error("Author does not exist");
    }

    if (!blogExists) {
      throw new Error("Blog does not exist");
    }

    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model("Comment", commentSchema);
