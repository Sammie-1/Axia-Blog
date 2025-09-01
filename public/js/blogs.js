// Blogs JavaScript file
class BlogsManager {
  constructor() {
    this.apiBaseUrl = "http://localhost:3000/api";
    this.currentPage = 1;
    this.currentLimit = 10;
    this.currentSearch = "";
    this.currentTag = "";
    this.blogs = [];
    this.totalBlogs = 0;
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.loadBlogs();
  }

  setupEventListeners() {
    // Search functionality
    const searchBtn = document.getElementById("searchBtn");
    const searchInput = document.getElementById("searchInput");
    const tagFilter = document.getElementById("tagFilter");

    if (searchBtn) {
      searchBtn.addEventListener("click", () => this.performSearch());
    }

    if (searchInput) {
      searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
          this.performSearch();
        }
      });
    }

    if (tagFilter) {
      tagFilter.addEventListener("change", () => this.handleTagFilter());
    }

    // Retry button
    const retryBtn = document.getElementById("retryBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => this.loadBlogs());
    }
  }

  async loadBlogs() {
    try {
      this.showLoadingState();

      const params = new URLSearchParams({
        page: this.currentPage,
        limit: this.currentLimit,
        status: "published",
      });

      if (this.currentSearch) {
        params.append("search", this.currentSearch);
      }

      if (this.currentTag) {
        params.append("tag", this.currentTag);
      }

      const response = await fetch(`${this.apiBaseUrl}/blogs?${params}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      this.blogs = data.blogs || [];
      this.totalBlogs = data.pagination?.total || 0;

      this.renderBlogs();
      this.renderPagination(data.pagination);
    } catch (error) {
      console.error("Failed to load blogs:", error);
      this.showErrorState(error.message);
    } finally {
      this.hideLoadingState();
    }
  }

  performSearch() {
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      this.currentSearch = searchInput.value.trim();
      this.currentPage = 1; // Reset to first page
      this.loadBlogs();
    }
  }

  handleTagFilter() {
    const tagFilter = document.getElementById("tagFilter");
    if (tagFilter) {
      this.currentTag = tagFilter.value;
      this.currentPage = 1; // Reset to first page
      this.loadBlogs();
    }
  }

  renderBlogs() {
    const blogsGrid = document.getElementById("blogsGrid");
    if (!blogsGrid) return;

    if (this.blogs.length === 0) {
      this.showEmptyState();
      return;
    }

    // Clear existing blogs
    blogsGrid.innerHTML = "";

    // Render each blog
    this.blogs.forEach((blog) => {
      const blogCard = this.createBlogCard(blog);
      blogsGrid.appendChild(blogCard);
    });

    // Show blogs container
    this.showBlogsContainer();
  }

  createBlogCard(blog) {
    const template = document.getElementById("blogCardTemplate");
    if (!template) {
      return this.createFallbackBlogCard(blog);
    }

    const clone = template.content.cloneNode(true);

    // Set blog data
    clone.querySelector(".blog-status").textContent =
      blog.status || "Published";
    clone.querySelector(".blog-read-time").textContent = `${
      blog.readTime || 5
    } min read`;
    clone.querySelector(".blog-title").textContent = blog.title;
    clone.querySelector(".blog-title").href = `blog.html?id=${blog._id}`;
    clone.querySelector(".blog-excerpt").textContent =
      blog.excerpt || this.truncateText(blog.content || "", 150);
    clone.querySelector(".blog-author-initial").textContent = this.getInitials(
      blog.author?.username || "A"
    );
    clone.querySelector(".blog-author").textContent =
      blog.author?.username || "Anonymous";
    clone.querySelector(".blog-date").textContent = this.formatDate(
      blog.createdAt
    );

    // Render tags
    const tagsContainer = clone.querySelector(".blog-tags");
    if (blog.tags && blog.tags.length > 0) {
      blog.tags.forEach((tag) => {
        const tagSpan = document.createElement("span");
        tagSpan.className =
          "inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs mr-2 mb-1";
        tagSpan.textContent = tag;
        tagsContainer.appendChild(tagSpan);
      });
    }

    return clone;
  }

  createFallbackBlogCard(blog) {
    const article = document.createElement("article");
    article.className =
      "bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300";

    article.innerHTML = `
            <div class="p-6">
                <div class="flex items-center mb-3">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        ${blog.status || "Published"}
                    </span>
                    <span class="ml-2 text-sm text-gray-500">
                        ${blog.readTime || 5} min read
                    </span>
                </div>
                
                <h3 class="text-xl font-semibold text-gray-900 mb-2">
                    <a href="blog.html?id=${blog._id}" class="hover:text-blue-600 transition-colors duration-200">${
                      blog.title
                    }</a>
                </h3>
                
                <p class="text-gray-600 mb-4">${
                  blog.excerpt || this.truncateText(blog.content || "", 150)
                }</p>
                
                <div class="flex items-center justify-between">
                    <div class="flex items-center">
                        <div class="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                            <span class="text-white text-sm font-medium">${this.getInitials(
                              blog.author?.username || "A"
                            )}</span>
                        </div>
                        <span class="ml-2 text-sm text-gray-700">${
                          blog.author?.username || "Anonymous"
                        }</span>
                    </div>
                    
                    <div class="text-sm text-gray-500">
                        ${this.formatDate(blog.createdAt)}
                    </div>
                </div>
                
                <div class="mt-4 flex flex-wrap gap-2">
                    ${(blog.tags || [])
                      .map(
                        (tag) =>
                          `<span class="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs mr-2 mb-1">${tag}</span>`
                      )
                      .join("")}
                </div>
            </div>
        `;

    return article;
  }

  renderPagination(pagination) {
    const paginationContainer = document.getElementById("pagination");
    if (!paginationContainer || !pagination) return;

    const { page, pages, total } = pagination;

    if (pages <= 1) {
      paginationContainer.innerHTML = "";
      return;
    }

    let paginationHTML = "";

    // Previous button
    if (page > 1) {
      paginationHTML += `
                <button class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-l-md hover:bg-gray-50" 
                        onclick="blogsManager.goToPage(${page - 1})">
                    Previous
                </button>
            `;
    }

    // Page numbers
    const startPage = Math.max(1, page - 2);
    const endPage = Math.min(pages, page + 2);

    for (let i = startPage; i <= endPage; i++) {
      paginationHTML += `
                <button class="px-3 py-2 text-sm font-medium ${
                  i === page
                    ? "text-blue-600 bg-blue-50 border border-blue-300"
                    : "text-gray-500 bg-white border border-gray-300 hover:bg-gray-50"
                }" 
                        onclick="blogsManager.goToPage(${i})">
                    ${i}
                </button>
            `;
    }

    // Next button
    if (page < pages) {
      paginationHTML += `
                <button class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-r-md hover:bg-gray-50" 
                        onclick="blogsManager.goToPage(${page + 1})">
                    Next
                </button>
            `;
    }

    paginationContainer.innerHTML = paginationHTML;
  }

  goToPage(page) {
    this.currentPage = page;
    this.loadBlogs();

    // Scroll to top of blogs section
    const blogsSection = document.querySelector(".max-w-7xl");
    if (blogsSection) {
      blogsSection.scrollIntoView({ behavior: "smooth" });
    }
  }

  // UI State Management
  showLoadingState() {
    const loadingState = document.getElementById("loadingState");
    const blogsContainer = document.getElementById("blogsContainer");
    const errorState = document.getElementById("errorState");
    const emptyState = document.getElementById("emptyState");

    if (loadingState) loadingState.classList.remove("hidden");
    if (blogsContainer) blogsContainer.classList.add("hidden");
    if (errorState) errorState.classList.add("hidden");
    if (emptyState) emptyState.classList.add("hidden");
  }

  hideLoadingState() {
    const loadingState = document.getElementById("loadingState");
    if (loadingState) loadingState.classList.add("hidden");
  }

  showBlogsContainer() {
    const blogsContainer = document.getElementById("blogsContainer");
    const emptyState = document.getElementById("emptyState");
    const errorState = document.getElementById("errorState");

    if (blogsContainer) blogsContainer.classList.remove("hidden");
    if (emptyState) emptyState.classList.add("hidden");
    if (errorState) errorState.classList.add("hidden");
  }

  showEmptyState() {
    const emptyState = document.getElementById("emptyState");
    const blogsContainer = document.getElementById("blogsContainer");
    const errorState = document.getElementById("errorState");

    if (emptyState) emptyState.classList.remove("hidden");
    if (blogsContainer) blogsContainer.classList.add("hidden");
    if (errorState) errorState.classList.add("hidden");
  }

  showErrorState(message) {
    const errorState = document.getElementById("errorState");
    const errorMessage = document.getElementById("errorMessage");
    const blogsContainer = document.getElementById("blogsContainer");
    const emptyState = document.getElementById("emptyState");

    if (errorState) errorState.classList.remove("hidden");
    if (errorMessage)
      errorMessage.textContent =
        message || "Failed to load blogs. Please try again later.";
    if (blogsContainer) blogsContainer.classList.add("hidden");
    if (emptyState) emptyState.classList.add("hidden");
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

  getInitials(name) {
    if (!name) return "A";

    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }
}

// Initialize blogs manager when DOM is loaded
let blogsManager;
document.addEventListener("DOMContentLoaded", () => {
  blogsManager = new BlogsManager();
});
