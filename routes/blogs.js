const express = require("express");
const { body, query } = require("express-validator");
const Blog = require("../models/Blog");
const { auth, requireUser, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validation");

const router = express.Router();

// Blog creation validation
const blogValidation = [
  body("title")
    .isLength({ min: 1, max: 200 })
    .withMessage("Title must be between 1 and 200 characters"),
  body("content").isLength({ min: 1 }).withMessage("Content cannot be empty"),
  body("excerpt")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Excerpt must be less than 500 characters"),
  body("tags").optional().isArray().withMessage("Tags must be an array"),
  body("status")
    .optional()
    .isIn(["draft", "published", "archived"])
    .withMessage("Invalid status value"),
];

// Create new blog post
router.post(
  "/",
  auth,
  requireUser,
  blogValidation,
  validate,
  async (req, res) => {
    try {
      const { title, content, excerpt, tags, status, featured } = req.body;

      const blog = new Blog({
        title,
        content,
        excerpt: excerpt || content.substring(0, 150) + "...",
        author: req.user._id,
        tags: tags || [],
        status: status || "draft",
        featured: featured || false,
        readTime: Math.ceil(content.split(" ").length / 200), // Rough estimate: 200 words per minute
      });

      await blog.save();

      const populatedBlog = await blog.populate("author", "username");

      res.status(201).json({
        message: "Blog post created successfully",
        blog: populatedBlog,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create blog post" });
    }
  }
);

// Get all published blog posts (public)
router.get(
  "/",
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
      .isIn(["draft", "published", "archived"])
      .withMessage("Invalid status"),
    query("tag").optional().isString().withMessage("Tag must be a string"),
    query("search")
      .optional()
      .isString()
      .withMessage("Search must be a string"),
  ],
  validate,
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 10,
        status = "published",
        tag,
        search,
      } = req.query;

      const query = { status };

      if (tag) {
        query.tags = tag;
      }

      if (search) {
        query.$text = { $search: search };
      }

      const skip = (page - 1) * limit;

      const [blogs, total] = await Promise.all([
        Blog.find(query)
          .populate("author", "username")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
          .select("-content"),
        Blog.countDocuments(query),
      ]);

      res.json({
        blogs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch blog posts" });
    }
  }
);

// Get single blog post by ID (public for published, private for drafts)
router.get("/:id", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id)
      .populate("author", "username")
      .populate("commentCount");

    if (!blog) {
      return res.status(404).json({ error: "Blog post not found" });
    }

    // Check if user can access draft posts
    if (blog.status === "draft") {
      const token = req.header("Authorization")?.replace("Bearer ", "");
      if (!token) {
        return res.status(403).json({ error: "Access denied to draft posts" });
      }

      try {
        const jwt = require("jsonwebtoken");
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.userId.toString() !== blog.author._id.toString()) {
          return res
            .status(403)
            .json({ error: "Access denied to draft posts" });
        }
      } catch (error) {
        return res.status(403).json({ error: "Access denied to draft posts" });
      }
    }

    res.json({ blog });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch blog post" });
  }
});

// Update blog post
router.put(
  "/:id",
  auth,
  requireUser,
  blogValidation,
  validate,
  async (req, res) => {
    try {
      const blog = await Blog.findById(req.params.id);

      if (!blog) {
        return res.status(404).json({ error: "Blog post not found" });
      }

      // Check if user is author or admin
      if (
        blog.author.toString() !== req.user._id.toString() &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updates = req.body;
      if (updates.content) {
        updates.readTime = Math.ceil(updates.content.split(" ").length / 200);
      }

      const updatedBlog = await Blog.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      }).populate("author", "username");

      res.json({
        message: "Blog post updated successfully",
        blog: updatedBlog,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to update blog post" });
    }
  }
);

// Delete blog post
router.delete("/:id", auth, requireUser, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ error: "Blog post not found" });
    }

    // Check if user is author or admin
    if (
      blog.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.json({ message: "Blog post deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete blog post" });
  }
});

// User: Get user's own blog posts
router.get(
  "/user/my-posts",
  auth,
  requireUser,
  [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
  ],
  validate,
  async (req, res) => {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (page - 1) * limit;

      const [blogs, total] = await Promise.all([
        Blog.find({ author: req.user._id })
          .populate("author", "username")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Blog.countDocuments({ author: req.user._id }),
      ]);

      res.json({
        blogs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user blog posts" });
    }
  }
);

// Admin: Get all blog posts (including drafts)
router.get(
  "/admin/all",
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
  ],
  validate,
  async (req, res) => {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (page - 1) * limit;

      const [blogs, total] = await Promise.all([
        Blog.find()
          .populate("author", "username")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Blog.countDocuments(),
      ]);

      res.json({
        blogs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch blog posts" });
    }
  }
);

module.exports = router;
