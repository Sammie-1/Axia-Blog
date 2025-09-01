const express = require("express");
const { body, query } = require("express-validator");
const Comment = require("../models/Comment");
const Blog = require("../models/Blog");
const { auth, requireUser, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validation");

const router = express.Router();

// Comment validation
const commentValidation = [
  body("content")
    .isLength({ min: 1, max: 1000 })
    .withMessage("Comment must be between 1 and 1000 characters"),
  body("blog").isMongoId().withMessage("Invalid blog ID"),
  body("parentComment")
    .optional()
    .isMongoId()
    .withMessage("Invalid parent comment ID"),
];

// Create new comment
router.post(
  "/",
  auth,
  requireUser,
  commentValidation,
  validate,
  async (req, res) => {
    try {
      const { content, blog: blogId, parentComment } = req.body;

      // Check if blog exists and is published
      const blog = await Blog.findById(blogId);
      if (!blog) {
        return res.status(404).json({ error: "Blog post not found" });
      }

      if (blog.status !== "published") {
        return res
          .status(403)
          .json({ error: "Cannot comment on unpublished blog posts" });
      }

      // Check if parent comment exists (for replies)
      if (parentComment) {
        const parent = await Comment.findById(parentComment);
        if (!parent) {
          return res.status(404).json({ error: "Parent comment not found" });
        }
      }

      const comment = new Comment({
        content,
        author: req.user._id,
        blog: blogId,
        parentComment: parentComment || null,
        status: "pending", // Default to pending for moderation
      });

      await comment.save();

      const populatedComment = await comment.populate([
        { path: "author", select: "username" },
        { path: "blog", select: "title" },
      ]);

      res.status(201).json({
        message: "Comment created successfully",
        comment: populatedComment,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create comment" });
    }
  }
);

// Get comments for a blog post
router.get(
  "/blog/:blogId",
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage("Limit must be between 1 and 50"),
    query("status")
      .optional()
      .isIn(["pending", "approved", "rejected"])
      .withMessage("Invalid status"),
  ],
  validate,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { page = 1, limit = 20, status = "approved" } = req.query;

      // Check if blog exists
      const blog = await Blog.findById(blogId);
      if (!blog) {
        return res.status(404).json({ error: "Blog post not found" });
      }

      const skip = (page - 1) * limit;

      const [comments, total] = await Promise.all([
        Comment.find({
          blog: blogId,
          status,
          parentComment: null, // Only top-level comments
        })
          .populate("author", "username")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Comment.countDocuments({
          blog: blogId,
          status,
          parentComment: null,
        }),
      ]);

      // Get replies for each comment
      const commentsWithReplies = await Promise.all(
        comments.map(async (comment) => {
          const replies = await Comment.find({
            parentComment: comment._id,
            status: "approved",
          })
            .populate("author", "username")
            .sort({ createdAt: 1 });

          return {
            ...comment.toObject(),
            replies,
          };
        })
      );

      res.json({
        comments: commentsWithReplies,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  }
);

// Update comment
router.put(
  "/:id",
  auth,
  requireUser,
  [
    body("content")
      .isLength({ min: 1, max: 1000 })
      .withMessage("Comment must be between 1 and 1000 characters"),
  ],
  validate,
  async (req, res) => {
    try {
      const comment = await Comment.findById(req.params.id);

      if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
      }

      // Check if user is author or admin
      if (
        comment.author.toString() !== req.user._id.toString() &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Only allow editing if comment is pending or approved
      if (comment.status === "rejected") {
        return res.status(400).json({ error: "Cannot edit rejected comments" });
      }

      const updatedComment = await Comment.findByIdAndUpdate(
        req.params.id,
        {
          content: req.body.content,
          isEdited: true,
        },
        { new: true, runValidators: true }
      ).populate("author", "username");

      res.json({
        message: "Comment updated successfully",
        comment: updatedComment,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to update comment" });
    }
  }
);

// Delete comment
router.delete("/:id", auth, requireUser, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    // Check if user is author or admin
    if (
      comment.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    await Comment.findByIdAndDelete(req.params.id);

    res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete comment" });
  }
});

// Admin: Moderate comment
router.patch(
  "/:id/moderate",
  auth,
  requireAdmin,
  [
    body("status")
      .isIn(["pending", "approved", "rejected"])
      .withMessage("Invalid status value"),
  ],
  validate,
  async (req, res) => {
    try {
      const { status } = req.body;

      const comment = await Comment.findById(req.params.id);
      if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
      }

      const updatedComment = await Comment.findByIdAndUpdate(
        req.params.id,
        { status },
        { new: true, runValidators: true }
      ).populate("author", "username");

      res.json({
        message: "Comment moderated successfully",
        comment: updatedComment,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to moderate comment" });
    }
  }
);

// Admin: Get all comments for moderation
router.get(
  "/admin/moderation",
  auth,
  requireAdmin,
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
    query("status")
      .optional()
      .isIn(["pending", "approved", "rejected"])
      .withMessage("Invalid status"),
  ],
  validate,
  async (req, res) => {
    try {
      const { page = 1, limit = 20, status } = req.query;
      const skip = (page - 1) * limit;

      const query = {};
      if (status) query.status = status;

      const [comments, total] = await Promise.all([
        Comment.find(query)
          .populate("author", "username")
          .populate("blog", "title")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Comment.countDocuments(query),
      ]);

      res.json({
        comments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to fetch comments for moderation" });
    }
  }
);

module.exports = router;
