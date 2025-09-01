// Dashboard JavaScript file
class DashboardManager {
  constructor() {
    this.apiBaseUrl = "http://localhost:3000/api";
    this.currentUser = null;
    this.userBlogs = [];
    this.init();
  }

  async init() {
    this.checkAuth();
    this.setupEventListeners();
    // Ensure profile data (incl. role) loads before fetching blogs
    try {
      await this.loadUserData();
    } catch (_) {
      // continue; loadUserBlogs will handle auth errors and fallbacks
    }
    await this.loadUserBlogs();
  }

  checkAuth() {
    const token = localStorage.getItem("authToken");
    if (!token) {
      window.location.href = "login.html";
      return;
    }

    this.currentUser = JSON.parse(localStorage.getItem("user"));
    if (!this.currentUser) {
      window.location.href = "login.html";
      return;
    }
  }

  setupEventListeners() {
    // Tab switching
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach((button) => {
      button.addEventListener("click", () =>
        this.switchTab(button.dataset.tab)
      );
    });

    // Profile form
    const profileForm = document.getElementById("profileForm");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) =>
        this.handleProfileUpdate(e)
      );
    }

    // Status filter
    const statusFilter = document.getElementById("statusFilter");
    if (statusFilter) {
      statusFilter.addEventListener("change", () => this.filterBlogs());
    }

    // New blog button
    const newBlogBtn = document.getElementById("newBlogBtn");
    if (newBlogBtn) {
      newBlogBtn.addEventListener("click", () => this.openBlogModal());
    }

    // Blog form
    const blogForm = document.getElementById("blogForm");
    if (blogForm) {
      blogForm.addEventListener("submit", (e) => this.handleBlogSubmit(e));
    }

    // Modal controls
    const closeModal = document.getElementById("closeModal");
    const cancelBlog = document.getElementById("cancelBlog");

    if (closeModal) {
      closeModal.addEventListener("click", () => this.closeBlogModal());
    }

    if (cancelBlog) {
      cancelBlog.addEventListener("click", () => this.closeBlogModal());
    }

    // Close modal when clicking outside
    const modal = document.getElementById("blogModal");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          this.closeBlogModal();
        }
      });
    }
  }

  switchTab(tabName) {
    // Update tab button styles
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach((btn) => {
      btn.classList.remove("border-primary", "text-primary");
      btn.classList.add("border-transparent", "text-gray-500");
    });

    const activeButton = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeButton) {
      activeButton.classList.remove("border-transparent", "text-gray-500");
      activeButton.classList.add("border-primary", "text-primary");
    }

    // Show/hide tab content
    const tabContents = document.querySelectorAll(".tab-content");
    tabContents.forEach((content) => {
      content.classList.add("hidden");
    });

    const activeContent = document.getElementById(tabName);
    if (activeContent) {
      activeContent.classList.remove("hidden");
    }
  }

  async loadUserData() {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${this.apiBaseUrl}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load user data");
      }

      const data = await response.json();
      this.currentUser = data.user;

      // Update UI
      this.updateUserInfo();
      this.updateProfileForm();
    } catch (error) {
      console.error("Failed to load user data:", error);
      this.showNotification("Failed to load user data", "error");
    }
  }

  async loadUserBlogs() {
    const token = localStorage.getItem("authToken");
    if (!token) {
      window.location.href = "login.html";
      return;
    }

    // Decide endpoint safely even if currentUser is not yet populated
    const isAdmin = this.currentUser && this.currentUser.role === "admin";
    const endpoint = isAdmin
      ? `${this.apiBaseUrl}/blogs/admin/all?limit=100`
      : `${this.apiBaseUrl}/blogs/user/my-posts?limit=100`;

    try {
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        let message = "Failed to load user blogs";
        try {
          const err = await response.json();
          if (err && err.error) message = err.error;
        } catch (_) {
          // ignore parse errors
        }

        if (response.status === 401 || response.status === 403) {
          this.showNotification("Session expired. Please sign in again.", "error");
          window.location.href = "login.html";
          return;
        }

        throw new Error(message + ` (status ${response.status})`);
      }

      const data = await response.json();
      this.userBlogs = data.blogs || [];

      // Update stats and render blogs
      this.updateStats();
      this.renderUserBlogs();
    } catch (error) {
      console.error("Failed to load user blogs:", error);
      this.showNotification(error.message || "Failed to load user blogs", "error");
    }
  }

  updateUserInfo() {
    const userName = document.getElementById("userName");
    const userRole = document.getElementById("userRole");
    const adminTab = document.getElementById("adminTab");

    if (userName) {
      userName.textContent = this.currentUser.username;
    }

    if (userRole) {
      userRole.textContent = this.currentUser.role;
    }

    // Show admin tab for admin users
    if (adminTab && this.currentUser.role === "admin") {
      adminTab.classList.remove("hidden");
    }
  }

  updateProfileForm() {
    const usernameInput = document.getElementById("profileUsername");
    const emailInput = document.getElementById("profileEmail");

    if (usernameInput) {
      usernameInput.value = this.currentUser.username || "";
    }

    if (emailInput) {
      emailInput.value = this.currentUser.email || "";
    }
  }

  updateStats() {
    const totalPosts = document.getElementById("totalPosts");
    const publishedPosts = document.getElementById("publishedPosts");
    const draftPosts = document.getElementById("draftPosts");

    const total = this.userBlogs.length;
    const published = this.userBlogs.filter(
      (blog) => blog.status === "published"
    ).length;
    const drafts = this.userBlogs.filter(
      (blog) => blog.status === "draft"
    ).length;

    if (totalPosts) totalPosts.textContent = total;
    if (publishedPosts) publishedPosts.textContent = published;
    if (draftPosts) draftPosts.textContent = drafts;
  }

  renderUserBlogs() {
    const container = document.getElementById("myBlogsContainer");
    if (!container) return;

    if (this.userBlogs.length === 0) {
      container.innerHTML = `
         <div class="text-center py-12">
           <div class="text-gray-400 mb-4">
             <svg class="h-12 w-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"></path>
             </svg>
           </div>
           <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No blog posts yet</h3>
           <p class="text-gray-600 dark:text-gray-300 mb-4">Start writing your first blog post to share your thoughts with the world.</p>
           <button onclick="dashboardManager.openBlogModal()" class="bg-primary hover:bg-secondary text-white px-4 py-2 rounded-lg font-medium">
             Create Your First Post
           </button>
         </div>
       `;
      return;
    }

    const filteredBlogs = this.getFilteredBlogs();

    container.innerHTML = filteredBlogs
      .map((blog) => this.createBlogRow(blog))
      .join("");
  }

  getFilteredBlogs() {
    const statusFilter = document.getElementById("statusFilter");
    const selectedStatus = statusFilter ? statusFilter.value : "";

    if (!selectedStatus) {
      return this.userBlogs;
    }

    return this.userBlogs.filter((blog) => blog.status === selectedStatus);
  }

  filterBlogs() {
    this.renderUserBlogs();
  }

  createBlogRow(blog) {
    const statusColors = {
      draft: "bg-yellow-100 text-yellow-800",
      published: "bg-green-100 text-green-800",
      archived: "bg-gray-100 text-gray-800",
    };

    return `
            <div class="border border-gray-200 dark:border-gray-800 rounded-lg p-4 mb-4 hover:shadow-md transition-shadow duration-200 bg-white dark:bg-gray-900">
                <div class="flex items-center justify-between">
                    <div class="flex-1">
                        <div class="flex items-center space-x-3 mb-2">
                            <h4 class="text-lg font-medium text-gray-900 dark:text-white">${
                              blog.title
                            }</h4>
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              statusColors[blog.status] ||
                              "bg-gray-100 text-gray-800"
                            }">
                                ${blog.status}
                            </span>
                        </div>
                        <p class="text-gray-600 dark:text-gray-300 text-sm mb-2">${
                          blog.excerpt ||
                          this.truncateText(blog.content || "", 100)
                        }</p>
                        <div class="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                            <span>${this.formatDate(blog.createdAt)}</span>
                            <span>${blog.readTime || 5} min read</span>
                            <span>${(blog.tags || []).join(", ")}</span>
                        </div>
                    </div>
                    <div class="flex items-center space-x-2">
                        <button onclick="dashboardManager.editBlog('${
                          blog._id
                        }')" 
                                class="text-blue-600 hover:text-blue-800 px-3 py-1 rounded text-sm font-medium">
                            Edit
                        </button>
                        <button onclick="dashboardManager.deleteBlog('${
                          blog._id
                        }')" 
                                class="text-red-600 hover:text-red-800 px-3 py-1 rounded text-sm font-medium">
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
  }

  async handleProfileUpdate(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const username = formData.get("username");
    const email = formData.get("email");

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${this.apiBaseUrl}/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username, email }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Profile update failed");
      }

      // Update stored user data
      this.currentUser.username = username;
      this.currentUser.email = email;
      localStorage.setItem("user", JSON.stringify(this.currentUser));

      this.showNotification("Profile updated successfully!", "success");
    } catch (error) {
      console.error("Profile update failed:", error);
      this.showNotification(error.message || "Profile update failed", "error");
    }
  }

  openBlogModal() {
    const modal = document.getElementById("blogModal");
    if (modal) {
      modal.classList.remove("hidden");
      document.body.style.overflow = "hidden";

      // Focus on title input
      const titleInput = document.getElementById("blogTitle");
      if (titleInput) {
        titleInput.focus();
      }
    }
  }

  closeBlogModal() {
    const modal = document.getElementById("blogModal");
    if (modal) {
      modal.classList.add("hidden");
      document.body.style.overflow = "auto";

      // Reset form and modal state
      this.resetBlogForm();
      this.resetModalState();
    }
  }

  resetModalState() {
    // Reset modal title
    const modalTitle = document.getElementById("modalTitle");
    if (modalTitle) {
      modalTitle.textContent = "Create New Blog Post";
    }

    // Reset save button
    const saveBtn = document.getElementById("saveBlog");
    if (saveBtn) {
      saveBtn.textContent = "Save Blog Post";
      delete saveBtn.dataset.blogId;
    }
  }

  resetBlogForm() {
    const form = document.getElementById("blogForm");
    if (form) {
      form.reset();
    }
  }

  async handleBlogSubmit(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const blogData = {
      title: formData.get("title"),
      content: formData.get("content"),
      excerpt: formData.get("excerpt") || null,
      status: formData.get("status"),
      tags: formData.get("tags")
        ? formData
            .get("tags")
            .split(",")
            .map((tag) => tag.trim())
            .filter((tag) => tag)
        : [],
      featured: formData.get("featured") === "on",
    };

    const saveBtn = document.getElementById("saveBlog");
    const isEditing = saveBtn && saveBtn.dataset.blogId;
    const blogId = isEditing ? saveBtn.dataset.blogId : null;

    try {
      this.showBlogLoadingState();

      let response;
      if (isEditing) {
        response = await this.updateBlog(blogId, blogData);
        // Update blog in local array
        const index = this.userBlogs.findIndex((b) => b._id === blogId);
        if (index !== -1) {
          this.userBlogs[index] = response.blog;
        }
        this.showNotification("Blog post updated successfully!", "success");
      } else {
        response = await this.createBlog(blogData);
        // Add new blog to local array
        this.userBlogs.unshift(response.blog);
        this.showNotification("Blog post created successfully!", "success");
      }

      // Update stats and re-render
      this.updateStats();
      this.renderUserBlogs();

      // Close modal
      this.closeBlogModal();
    } catch (error) {
      console.error(
        isEditing
          ? "Failed to update blog post:"
          : "Failed to create blog post:",
        error
      );
      this.showNotification(
        error.message ||
          (isEditing
            ? "Failed to update blog post"
            : "Failed to create blog post"),
        "error"
      );
    } finally {
      this.hideBlogLoadingState();
    }
  }

  async createBlog(blogData) {
    const token = localStorage.getItem("authToken");
    const response = await fetch(`${this.apiBaseUrl}/blogs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(blogData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to create blog post");
    }

    return await response.json();
  }

  async updateBlog(blogId, blogData) {
    const token = localStorage.getItem("authToken");
    const response = await fetch(`${this.apiBaseUrl}/blogs/${blogId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(blogData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to update blog post");
    }

    return await response.json();
  }

  showBlogLoadingState() {
    const saveBtn = document.getElementById("saveBlog");
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML =
        '<span class="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> Saving...';
    }
  }

  hideBlogLoadingState() {
    const saveBtn = document.getElementById("saveBlog");
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = "Save Blog Post";
    }
  }

  editBlog(blogId) {
    const blog = this.userBlogs.find((b) => b._id === blogId);
    if (!blog) {
      this.showNotification("Blog not found", "error");
      return;
    }

    // Populate form with blog data
    this.populateBlogForm(blog);

    // Update modal title
    const modalTitle = document.getElementById("modalTitle");
    if (modalTitle) {
      modalTitle.textContent = "Edit Blog Post";
    }

    // Update save button
    const saveBtn = document.getElementById("saveBlog");
    if (saveBtn) {
      saveBtn.textContent = "Update Blog Post";
      saveBtn.dataset.blogId = blogId;
    }

    // Open modal
    this.openBlogModal();
  }

  populateBlogForm(blog) {
    const titleInput = document.getElementById("blogTitle");
    const contentInput = document.getElementById("blogContent");
    const excerptInput = document.getElementById("blogExcerpt");
    const statusInput = document.getElementById("blogStatus");
    const tagsInput = document.getElementById("blogTags");
    const featuredInput = document.getElementById("blogFeatured");

    if (titleInput) titleInput.value = blog.title || "";
    if (contentInput) contentInput.value = blog.content || "";
    if (excerptInput) excerptInput.value = blog.excerpt || "";
    if (statusInput) statusInput.value = blog.status || "draft";
    if (tagsInput) tagsInput.value = (blog.tags || []).join(", ");
    if (featuredInput) featuredInput.checked = blog.featured || false;
  }

  async deleteBlog(blogId) {
    if (
      !confirm(
        "Are you sure you want to delete this blog post? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${this.apiBaseUrl}/blogs/${blogId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete blog post");
      }

      // Remove from local array and re-render
      this.userBlogs = this.userBlogs.filter((blog) => blog._id !== blogId);
      this.updateStats();
      this.renderUserBlogs();

      this.showNotification("Blog post deleted successfully!", "success");
    } catch (error) {
      console.error("Failed to delete blog post:", error);
      this.showNotification("Failed to delete blog post", "error");
    }
  }

  // Utility Methods
  formatDate(dateString) {
    if (!dateString) return "Unknown date";

    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  truncateText(text, maxLength = 150) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  }

  showNotification(message, type = "info") {
    // Create notification element
    const notification = document.createElement("div");
    notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
      type === "error"
        ? "bg-red-500 text-white"
        : type === "success"
        ? "bg-green-500 text-white"
        : "bg-blue-500 text-white"
    }`;

    notification.textContent = message;

    // Add to page
    document.body.appendChild(notification);

    // Remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }
}

// Initialize dashboard manager when DOM is loaded
let dashboardManager;
document.addEventListener("DOMContentLoaded", () => {
  dashboardManager = new DashboardManager();
});
